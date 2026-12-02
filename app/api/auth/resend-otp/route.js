import { NextResponse } from 'next/server';
import { forgotPasswordSchema } from '@/lib/validations/auth';
import { issuePasswordResetOtp } from '@/lib/otp';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/resend-otp
 * Invalidates any previously active PASSWORD_RESET OTPs and issues a fresh 6-digit OTP.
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
    console.error('Resend OTP error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to resend verification code right now.',
      },
      { status: 500 }
    );
  }
}
