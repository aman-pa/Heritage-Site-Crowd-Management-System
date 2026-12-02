import { NextResponse } from 'next/server';
import crypto from 'crypto';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import { forgotPasswordSchema } from '@/lib/validations/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import {
  getEmailServiceStatus,
  parseAndValidateSenderAddress,
  resolveFrontendBaseUrl,
  sendTransactionalEmail,
} from '@/lib/email';
import { buildPasswordResetEmail } from '@/lib/emailTemplates';

export const dynamic = 'force-dynamic';

const RESET_TOKEN_TTL_MINUTES = 20;
const PER_ACCOUNT_COOLDOWN_MS = 60 * 1000; // 1 minute cooldown per account
const GENERIC_RESPONSE_MESSAGE =
  'If an active account exists with that email address, a password reset link has been sent.';

/**
 * GET /api/auth/forgot-password
 * Returns safe, non-sensitive email service testing-mode metadata so the UI can clearly inform visitors.
 */
export async function GET() {
  const status = getEmailServiceStatus();
  return NextResponse.json(
    {
      success: true,
      data: {
        testingMode: status.testingMode,
        senderValid: status.senderValid,
        hasApiKey: status.hasApiKey,
        testingRestrictionNote: status.testingRestrictionNote,
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/auth/forgot-password
 * Issues a cryptographically secure, SHA-256 hashed, single-use reset token
 * and emails a reset link via Resend without leaking account existence.
 */
export async function POST(request) {
  try {
    const clientIp = getClientIp(request);
    const rateCheck = checkRateLimit('forgot_password_ip', clientIp, 10, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          code: 'RATE_LIMITED',
          message: `Too many password reset requests. Please try again in ${Math.ceil(
            rateCheck.retryAfterSeconds / 60
          )} minute(s).`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const validation = forgotPasswordSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.error.errors[0]?.message || 'Please enter a valid email address.',
        },
        { status: 400 }
      );
    }

    const { email } = validation.data;

    // Validate backend EMAIL_FROM configuration strictly before querying user existence
    const senderCheck = parseAndValidateSenderAddress(process.env.EMAIL_FROM);
    if (!senderCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          code: senderCheck.errorCode,
          message: senderCheck.error,
        },
        { status: 500 }
      );
    }

    const emailStatus = getEmailServiceStatus();
    const responseMeta = {
      testingMode: emailStatus.testingMode,
      testingRestrictionNote: emailStatus.testingRestrictionNote,
    };

    try {
      await connectToDatabase();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: 'Authentication service is temporarily unavailable. Please try again shortly.',
        },
        { status: 503 }
      );
    }

    const user = await User.findOne({ email }).select('+passwordResetRequestedAt');

    // Anti-enumeration: always return the exact same response when user does not exist or is suspended
    if (!user || user.isActive === false) {
      return NextResponse.json(
        { success: true, message: GENERIC_RESPONSE_MESSAGE, meta: responseMeta },
        { status: 200 }
      );
    }

    // Per-account resend cooldown to prevent email flooding while preserving anti-enumeration
    if (
      user.passwordResetRequestedAt &&
      Date.now() - new Date(user.passwordResetRequestedAt).getTime() < PER_ACCOUNT_COOLDOWN_MS
    ) {
      return NextResponse.json(
        { success: true, message: GENERIC_RESPONSE_MESSAGE, meta: responseMeta },
        { status: 200 }
      );
    }

    // Generate cryptographically random token (256-bit) and store only its SHA-256 hash
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

    await User.findByIdAndUpdate(user._id, {
      $set: {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: expiresAt,
        passwordResetRequestedAt: new Date(),
      },
    });

    const baseUrl = resolveFrontendBaseUrl(request);
    const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const { subject, html, text } = buildPasswordResetEmail({
      name: user.name,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
      baseUrl,
    });

    await sendTransactionalEmail({
      type: 'password_reset',
      to: user.email,
      subject,
      html,
      text,
      userId: user._id.toString(),
      metadata: {
        expiresAt: expiresAt.toISOString(),
        resetBaseUrl: baseUrl,
      },
    });

    return NextResponse.json(
      { success: true, message: GENERIC_RESPONSE_MESSAGE, meta: responseMeta },
      { status: 200 }
    );
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to process password reset request right now.',
      },
      { status: 500 }
    );
  }
}
