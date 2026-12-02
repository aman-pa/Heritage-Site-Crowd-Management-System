import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/adminAuth';
import {
  getEmailServiceStatus,
  resolveFrontendBaseUrl,
  sendTransactionalEmail,
} from '@/lib/email';
import { buildAdminTestEmail } from '@/lib/emailTemplates';

export const dynamic = 'force-dynamic';

const testEmailSchema = z.object({
  recipient: z
    .string({ required_error: 'Recipient email address is required.' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid recipient email address.'),
});

/**
 * POST /api/admin/emails/test
 * Sends a diagnostic test email via Resend so admins can verify delivery cleanly
 * and see accurate server-side testing-mode restrictions when unauthorized recipients are tested.
 */
export async function POST(request) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const validation = testEmailSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.error.errors[0]?.message || 'Invalid recipient email address.',
        },
        { status: 400 }
      );
    }

    const { recipient } = validation.data;
    const status = getEmailServiceStatus();
    const baseUrl = resolveFrontendBaseUrl(request);

    const { subject, html, text } = buildAdminTestEmail({
      recipient,
      sender: status.sender,
      testingMode: status.testingMode,
      baseUrl,
    });

    const result = await sendTransactionalEmail({
      type: 'test_email',
      to: recipient,
      subject,
      html,
      text,
      userId: auth.adminUser.id,
      forceLiveSend: true,
      metadata: {
        initiatedByAdmin: auth.adminUser.email,
      },
    });

    if (!result.success) {
      const httpStatus =
        result.errorCode === 'MISSING_API_KEY' ||
        result.errorCode === 'MISSING_EMAIL_FROM' ||
        result.errorCode === 'INVALID_EMAIL_FROM'
          ? 500
          : result.errorCode === 'TESTING_MODE_RECIPIENT_RESTRICTED'
          ? 422
          : 502;

      return NextResponse.json(
        {
          success: false,
          code: result.errorCode,
          message: result.error || 'Test email delivery failed.',
          data: {
            status: result.status.toUpperCase(),
            logId: result.logId,
            testingMode: result.testingMode,
          },
        },
        { status: httpStatus }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: `Test email sent to ${recipient} (Resend ID: ${result.emailId}).`,
        data: {
          status: result.status.toUpperCase(),
          emailId: result.emailId,
          logId: result.logId,
          testingMode: result.testingMode,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin test email route error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to execute test email send.', error: error.message },
      { status: 500 }
    );
  }
}
