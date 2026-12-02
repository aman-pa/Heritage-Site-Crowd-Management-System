import { NextResponse } from 'next/server';
import { resetPasswordSchema } from '@/lib/validations/auth';
import { clearAuthCookie } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { completePasswordResetWithAuthToken } from '@/lib/otp';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/reset-password
 * Legacy link-based password reset has been completely replaced by 6-digit email OTP verification.
 */
export async function GET() {
  return NextResponse.json(
    {
      success: false,
      valid: false,
      code: 'RESET_LINKS_DISABLED',
      message:
        'Password reset links are disabled. Please verify your email using a 6-digit OTP at /forgot-password.',
    },
    { status: 410 }
  );
}

/**
 * POST /api/auth/reset-password
 * Validates a short-lived, single-use resetAuthorizationToken issued after OTP verification,
 * enforces strong password rules, hashes with bcrypt (12 salt rounds), and notifies user via email.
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
          code: 'VALIDATION_ERROR',
          message: errorMessages[0] || 'Invalid password reset request.',
          errors: errorMessages,
        },
        { status: 400 }
      );
    }

    const { resetAuthorizationToken, newPassword } = validation.data;
    const result = await completePasswordResetWithAuthToken({
      resetAuthorizationToken,
      newPassword,
      request,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          code: result.code,
          message: result.message,
        },
        { status: result.statusCode }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        message: result.message,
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
        message: 'An error occurred while updating your password. Please try again.',
      },
      { status: 500 }
    );
  }
}
