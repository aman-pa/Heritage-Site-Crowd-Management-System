import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '@/lib/mongodb';
import { requireAdmin } from '@/lib/adminAuth';
import {
  retryBookingNotification,
  retryEmailLogById,
} from '@/lib/bookingEmails';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/emails/retry
 * Safely retries a failed EmailLog or failed booking notification without duplicating
 * already-sent deliveries or replaying password-reset secret tokens.
 */
export async function POST(request) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const { logId, bookingId, type } = body || {};

    await connectToDatabase();

    let result;
    if (logId) {
      if (!mongoose.Types.ObjectId.isValid(logId)) {
        return NextResponse.json(
          { success: false, message: 'Invalid email log ID.' },
          { status: 400 }
        );
      }
      result = await retryEmailLogById(logId, request);
    } else if (bookingId && type) {
      if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        return NextResponse.json(
          { success: false, message: 'Invalid booking ID.' },
          { status: 400 }
        );
      }
      result = await retryBookingNotification(bookingId, type, request);
    } else {
      return NextResponse.json(
        {
          success: false,
          message: 'Either logId or (bookingId and type) is required.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data || null,
      },
      { status: result.statusCode || (result.success ? 200 : 400) }
    );
  } catch (error) {
    console.error('Admin email retry error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retry email delivery.', error: error.message },
      { status: 500 }
    );
  }
}
