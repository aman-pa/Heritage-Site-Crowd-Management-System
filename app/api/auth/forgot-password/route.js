import { NextResponse } from 'next/server';
import { forgotPasswordSchema } from '@/lib/validations/auth';
import { getEmailServiceStatus } from '@/lib/email';
import {
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MINUTES,
  issuePasswordResetOtp,
} from '@/lib/otp';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/forgot-password
 * Returns safe, non-sensitive email service testing-mode metadata and OTP configuration.
 */
export async function GET() {
  const status = getEmailServiceStatus();
  return NextResponse.json(
    {
      success: true,
      data: {
        provider: status.provider,
        testingMode: status.testingMode,
        senderValid: status.senderValid,
        hasApiKey: status.hasApiKey,
        testingRestrictionNote: status.testingRestrictionNote,
        otpExpiresInSeconds: OTP_TTL_MINUTES * 60,
        resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/auth/forgot-password
 * Validates registered email format, generates a cryptographically secure 6-digit OTP
 * (stored strictly as a salted HMAC hash with 5-minute TTL), invalidates prior active OTPs,
 * and delivers the verification code via Resend.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const validation = forgotPasswordSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_EMAIL',
          message:
            validation.error.errors[0]?.message || 'Please enter a valid email address.',
        },
        { status: 400 }
      );
    }

    const result = await issuePasswordResetOtp({
      email: validation.data.email,
      request,
    });

    const headers = {};
    if (result.retryAfterSeconds) {
      headers['Retry-After'] = String(result.retryAfterSeconds);
    }

    return NextResponse.json(
      {
        success: result.ok,
        ...(result.code ? { code: result.code } : {}),
        message: result.message,
        ...(result.data ? { data: result.data } : {}),
        ...(result.meta ? { meta: result.meta } : {}),
      },
      { status: result.statusCode, headers }
    );
  } catch (error) {
    console.error('Forgot password OTP error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to process password reset request right now.',
      },
      { status: 500 }
    );
  }
}
