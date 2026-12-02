import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import { resetPasswordSchema } from '@/lib/validations/auth';
import { clearAuthCookie } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { resolveFrontendBaseUrl, sendTransactionalEmail } from '@/lib/email';
import { buildPasswordChangedEmail } from '@/lib/emailTemplates';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/reset-password?token=...
 * Checks whether a password reset token is currently valid and unexpired without consuming it.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawToken = (searchParams.get('token') || '').trim();

    if (!rawToken || rawToken.length < 32) {
      return NextResponse.json(
        { success: false, valid: false, message: 'Invalid password reset token.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
      isActive: { $ne: false },
    }).select('_id');

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          message: 'This password reset link is invalid or has expired.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, valid: true }, { status: 200 });
  } catch (error) {
    console.error('Reset token validation error:', error);
    return NextResponse.json(
      { success: false, valid: false, message: 'Unable to validate reset link.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/auth/reset-password
 * Validates single-use cryptographic reset token, updates password with bcrypt (12 salt rounds),
 * and atomically invalidates the token.
 */
export async function POST(request) {
  try {
    const clientIp = getClientIp(request);
    const rateCheck = checkRateLimit('reset_password_ip', clientIp, 15, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Too many password reset attempts. Please try again later.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const validation = resetPasswordSchema.safeParse(body);
    if (!validation.success) {
      const errorMessages = validation.error.errors.map((e) => e.message);
      return NextResponse.json(
        {
          success: false,
          message: errorMessages[0] || 'Invalid password reset request.',
          errors: errorMessages,
        },
        { status: 400 }
      );
    }

    const { token, newPassword } = validation.data;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    await connectToDatabase();

    // Hash new password using bcrypt with 12 rounds (matching register & password change)
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Atomic single-use token validation + invalidation to block replay/race reuse
    const updatedUser = await User.findOneAndUpdate(
      {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
        isActive: { $ne: false },
      },
      {
        $set: {
          password: hashedPassword,
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_OR_EXPIRED_TOKEN',
          message: 'This password reset link is invalid, expired, or has already been used.',
        },
        { status: 400 }
      );
    }

    // Trigger non-blocking Password Changed security notification
    try {
      const baseUrl = resolveFrontendBaseUrl(request);
      const changedMail = buildPasswordChangedEmail({
        name: updatedUser.name,
        email: updatedUser.email,
        changedAt: new Date(),
        method: 'Password Reset Link',
        baseUrl,
      });
      await sendTransactionalEmail({
        type: 'password_changed',
        to: updatedUser.email,
        subject: changedMail.subject,
        html: changedMail.html,
        text: changedMail.text,
        userId: updatedUser._id.toString(),
        metadata: { method: 'Password Reset Link' },
      });
    } catch (mailErr) {
      console.warn('Password changed email warning (reset-password):', mailErr.message);
    }

    const response = NextResponse.json(
      {
        success: true,
        message: 'Your password has been reset successfully. You may now sign in with your new password.',
      },
      { status: 200 }
    );
    clearAuthCookie(response);
    return response;
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'An error occurred while resetting your password. Please try again.',
      },
      { status: 500 }
    );
  }
}
