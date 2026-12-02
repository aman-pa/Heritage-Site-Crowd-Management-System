import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { requireAdmin } from '@/lib/adminAuth';
import EmailLog from '@/models/EmailLog';
import { getEmailServiceStatus } from '@/lib/email';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/emails
 * Lists EmailLog records with filtering, summary metrics, and safe Resend configuration status.
 * Never returns API keys or credentials.
 */
export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status')?.trim().toLowerCase() || '';
    const type = searchParams.get('type')?.trim() || '';
    const search = searchParams.get('search')?.trim() || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (type && type !== 'all') {
      query.type = type;
    }
    if (search) {
      query.$or = [
        { recipient: { $regex: search, $options: 'i' } },
        { bookingReference: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { resendId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [logs, total, statusBuckets] = await Promise.all([
      EmailLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      EmailLog.countDocuments(query),
      EmailLog.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = {
      total: 0,
      sent: 0,
      failed: 0,
      pending: 0,
      skipped: 0,
    };

    for (const bucket of statusBuckets) {
      const key = bucket._id;
      if (key && key in summary) {
        summary[key] = bucket.count;
      }
      summary.total += bucket.count;
    }

    const formattedLogs = logs.map((doc) => ({
      id: doc._id.toString(),
      type: doc.type,
      typeCode: (doc.type || '').toUpperCase(),
      recipient: doc.recipient,
      subject: doc.subject,
      from: doc.from,
      status: doc.status,
      statusLabel: (doc.status || 'pending').toUpperCase(),
      resendId: doc.resendId || null,
      errorCode: doc.errorCode || null,
      errorMessage: doc.errorMessage || null,
      retryCount: doc.retryCount || 0,
      lastRetryAt: doc.lastRetryAt || null,
      bookingId: doc.booking ? doc.booking.toString() : null,
      bookingReference: doc.bookingReference || null,
      canRetry:
        ['failed', 'pending'].includes(doc.status) &&
        doc.type !== 'password_reset' &&
        doc.type !== 'password_reset_otp' &&
        doc.type !== 'test_email',
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data: {
        serviceStatus: getEmailServiceStatus(),
        summary,
        logs: formattedLogs,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    console.error('Admin email logs fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve email notification logs.', error: error.message },
      { status: 500 }
    );
  }
}
