import { NextResponse } from 'next/server';
import { verifyOtpSchema } from '@/lib/validations/auth';
import { verifyPasswordResetOtp } from '@/lib/otp';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/verify-otp
 * Verifies a 6-digit PASSWORD_RESET OTP atomically on the backend.
 * Enforces expiration (5 min), single-use, attempt limits (max 5), and rate limiting.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const validation = verifyOtpSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INPUT',
          message:
            validation.error.errors[0]?.message ||
            'Please provide a valid email address and 6-digit verification code.',
        },
        { status: 400 }
      );
    }

    const { email, otp } = validation.data;
    const result = await verifyPasswordResetOtp({
      email,
      otp,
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
      },
      { status: result.statusCode, headers }
    );
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to verify verification code right now.',
      },
      { status: 500 }
    );
  }
}
