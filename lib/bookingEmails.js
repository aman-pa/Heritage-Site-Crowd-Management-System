import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Refund from '../models/Refund.js';
import EmailLog from '../models/EmailLog.js';
import { ensureBookingQRCode } from './tickets.js';
import { getLiveSiteBySlug } from './sites.js';
import {
  resolveFrontendBaseUrl,
  sendTransactionalEmail,
} from './email.js';
import {
  buildBookingConfirmationEmail,
  buildPaymentReceiptEmail,
  buildBookingCancellationEmail,
  buildRefundProcessedEmail,
  buildWelcomeEmail,
  buildPasswordChangedEmail,
} from './emailTemplates.js';

async function resolveBookingContext(bookingDoc, request = null) {
  const registeredUser = await User.findById(bookingDoc.user)
    .select('name email')
    .lean();
  const recipientEmail =
    registeredUser?.email || bookingDoc.visitorDetails?.primaryEmail || '';
  const customerName =
    bookingDoc.visitorDetails?.primaryName ||
    registeredUser?.name ||
    'Valued Visitor';

  const liveSite = await getLiveSiteBySlug(bookingDoc.heritageSite).catch(() => null);
  const destinationAddress =
    bookingDoc.siteLocation ||
    (liveSite
      ? [liveSite.location, liveSite.state, liveSite.country || 'India']
          .filter(Boolean)
          .join(', ')
      : 'India');

  const baseUrl = resolveFrontendBaseUrl(request);

  return {
    recipientEmail,
    customerName,
    destinationAddress,
    baseUrl,
  };
}

/**
 * Atomically send Booking Confirmation & Payment Receipt emails after verified payment confirmation.
 * Prevents duplicate emails during concurrent webhook / verify polling retries,
 * and ensures email delivery failures never fail payment settlement.
 */
export async function sendPostPaymentBookingEmails(
  bookingId,
  request = null,
  options = {}
) {
  const results = { confirmation: null, receipt: null };
  if (!bookingId) return results;

  const { resendClient = null, forceLiveSend = false } = options || {};

  try {
    const initialBooking = await Booking.findById(bookingId);
    if (!initialBooking) return results;

    const isPaid = ['paid', 'completed'].includes(initialBooking.paymentStatus);
    if (initialBooking.bookingStatus !== 'confirmed' || !isPaid) {
      return results;
    }

    let hydratedBooking = initialBooking;
    if (!hydratedBooking.qrCodeDataUrl || !hydratedBooking.ticketCode) {
      const qrRes = await ensureBookingQRCode(hydratedBooking._id.toString());
      if (qrRes.success && qrRes.booking) {
        hydratedBooking = qrRes.booking;
      }
    }

    const { recipientEmail, customerName, destinationAddress, baseUrl } =
      await resolveBookingContext(hydratedBooking, request);

    if (!recipientEmail) {
      return results;
    }

    // 1. Atomic claim for Booking Confirmation Email (never auto-replays sent, sending, skipped, or failed)
    const confirmationClaim = await Booking.findOneAndUpdate(
      {
        _id: hydratedBooking._id,
        bookingStatus: 'confirmed',
        paymentStatus: { $in: ['paid', 'completed'] },
        'notifications.confirmationEmailStatus': {
          $nin: ['sending', 'sent', 'skipped', 'failed'],
        },
      },
      { $set: { 'notifications.confirmationEmailStatus': 'sending' } },
      { new: true }
    );

    if (confirmationClaim) {
      const { subject, html, text, attachments } = buildBookingConfirmationEmail({
        booking: hydratedBooking,
        customerName,
        customerEmail: recipientEmail,
        destinationAddress,
        baseUrl,
      });

      const sendRes = await sendTransactionalEmail({
        type: 'booking_confirmation',
        to: recipientEmail,
        subject,
        html,
        text,
        attachments,
        userId: hydratedBooking.user?.toString(),
        bookingId: hydratedBooking._id.toString(),
        bookingReference: hydratedBooking.bookingReference,
        metadata: { ticketCode: hydratedBooking.ticketCode },
        resendClient,
        forceLiveSend,
      });

      results.confirmation = sendRes;

      await Booking.findByIdAndUpdate(hydratedBooking._id, {
        $set: {
          'notifications.confirmationEmailStatus': sendRes.status,
          'notifications.confirmationEmailId': sendRes.emailId,
          'notifications.confirmationEmailSentAt': sendRes.status === 'sent' ? new Date() : null,
          'notifications.confirmationEmailError': sendRes.error || null,
        },
      });
    }

    // 2. Atomic claim for Payment Receipt Email
    const receiptClaim = await Booking.findOneAndUpdate(
      {
        _id: hydratedBooking._id,
        bookingStatus: 'confirmed',
        paymentStatus: { $in: ['paid', 'completed'] },
        'notifications.receiptEmailStatus': {
          $nin: ['sending', 'sent', 'skipped', 'failed'],
        },
      },
      { $set: { 'notifications.receiptEmailStatus': 'sending' } },
      { new: true }
    );

    if (receiptClaim) {
      const { subject, html, text } = buildPaymentReceiptEmail({
        booking: hydratedBooking,
        customerName,
        destinationAddress,
        baseUrl,
      });

      const receiptRes = await sendTransactionalEmail({
        type: 'payment_receipt',
        to: recipientEmail,
        subject,
        html,
        text,
        userId: hydratedBooking.user?.toString(),
        bookingId: hydratedBooking._id.toString(),
        bookingReference: hydratedBooking.bookingReference,
        metadata: {
          cfPaymentId: hydratedBooking.payment?.cfPaymentId || null,
          cashfreeOrderId: hydratedBooking.payment?.cashfreeOrderId || null,
        },
        resendClient,
        forceLiveSend,
      });

      results.receipt = receiptRes;

      await Booking.findByIdAndUpdate(hydratedBooking._id, {
        $set: {
          'notifications.receiptEmailStatus': receiptRes.status,
          'notifications.receiptEmailId': receiptRes.emailId,
          'notifications.receiptEmailSentAt': receiptRes.status === 'sent' ? new Date() : null,
          'notifications.receiptEmailError': receiptRes.error || null,
        },
      });
    }

    return results;
  } catch (err) {
    console.error('[BookingEmails] Failed processing post-payment emails:', err.message);
    return results;
  }
}

/**
 * Atomically send Booking Cancellation notification once for a cancelled reservation.
 */
export async function sendBookingCancellationEmail(bookingId, request = null) {
  if (!bookingId) return null;
  try {
    const claim = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        bookingStatus: 'cancelled',
        'notifications.cancellationEmailStatus': { $nin: ['sending', 'sent', 'skipped'] },
      },
      { $set: { 'notifications.cancellationEmailStatus': 'sending' } },
      { new: true }
    );

    if (!claim) return null;

    const { recipientEmail, customerName, baseUrl } = await resolveBookingContext(
      claim,
      request
    );
    if (!recipientEmail) {
      await Booking.findByIdAndUpdate(claim._id, {
        $set: {
          'notifications.cancellationEmailStatus': 'failed',
          'notifications.cancellationEmailError': 'Visitor email address missing.',
        },
      });
      return null;
    }

    const { subject, html, text } = buildBookingCancellationEmail({
      booking: claim,
      customerName,
      customerEmail: recipientEmail,
      baseUrl,
    });

    const sendRes = await sendTransactionalEmail({
      type: 'booking_cancellation',
      to: recipientEmail,
      subject,
      html,
      text,
      userId: claim.user?.toString(),
      bookingId: claim._id.toString(),
      bookingReference: claim.bookingReference,
      metadata: {
        refundStatus: claim.cancellation?.refundStatus || 'none',
        refundAmount: claim.cancellation?.refundAmount || 0,
      },
    });

    await Booking.findByIdAndUpdate(claim._id, {
      $set: {
        'notifications.cancellationEmailStatus': sendRes.status,
        'notifications.cancellationEmailId': sendRes.emailId,
        'notifications.cancellationEmailSentAt': sendRes.status === 'sent' ? new Date() : null,
        'notifications.cancellationEmailError': sendRes.error || null,
      },
    });

    return sendRes;
  } catch (err) {
    console.error('[BookingEmails] Failed sending cancellation email:', err.message);
    return null;
  }
}

/**
 * Atomically send Refund Processed notification once when a refund reaches REFUNDED / refunded settlement.
 */
export async function sendRefundProcessedEmail({ bookingId, refundDoc = null, request = null }) {
  if (!bookingId) return null;
  try {
    const claim = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        $or: [
          { paymentStatus: 'refunded' },
          { 'refund.status': 'REFUNDED' },
        ],
        'notifications.refundEmailStatus': { $nin: ['sending', 'sent', 'skipped'] },
      },
      { $set: { 'notifications.refundEmailStatus': 'sending' } },
      { new: true }
    );

    if (!claim) return null;

    const resolvedRefund =
      refundDoc ||
      (claim.refund?.refundRef
        ? await Refund.findById(claim.refund.refundRef).lean().catch(() => null)
        : await Refund.findOne({ booking: claim._id, status: 'REFUNDED' }).lean().catch(() => null));

    const { recipientEmail, customerName, baseUrl } = await resolveBookingContext(
      claim,
      request
    );
    if (!recipientEmail) {
      await Booking.findByIdAndUpdate(claim._id, {
        $set: {
          'notifications.refundEmailStatus': 'failed',
          'notifications.refundEmailError': 'Visitor email address missing.',
        },
      });
      return null;
    }

    const { subject, html, text } = buildRefundProcessedEmail({
      booking: claim,
      refund: resolvedRefund,
      customerName,
      customerEmail: recipientEmail,
      baseUrl,
    });

    const sendRes = await sendTransactionalEmail({
      type: 'refund_processed',
      to: recipientEmail,
      subject,
      html,
      text,
      userId: claim.user?.toString(),
      bookingId: claim._id.toString(),
      bookingReference: claim.bookingReference,
      metadata: {
        refundId: resolvedRefund?.refundId || claim.refund?.refundId || null,
      },
    });

    await Booking.findByIdAndUpdate(claim._id, {
      $set: {
        'notifications.refundEmailStatus': sendRes.status,
        'notifications.refundEmailId': sendRes.emailId,
        'notifications.refundEmailSentAt': sendRes.status === 'sent' ? new Date() : null,
        'notifications.refundEmailError': sendRes.error || null,
      },
    });

    return sendRes;
  } catch (err) {
    console.error('[BookingEmails] Failed sending refund processed email:', err.message);
    return null;
  }
}

/**
 * Safely retry a specific failed booking notification from the Admin Portal.
 */
export async function retryBookingNotification(
  bookingId,
  type,
  request = null,
  existingLogId = null,
  options = {}
) {
  const { resendClient = null } = options || {};
  const allowedBookingTypes = new Set([
    'booking_confirmation',
    'payment_receipt',
    'booking_cancellation',
    'refund_processed',
  ]);
  if (!allowedBookingTypes.has(type)) {
    return { success: false, statusCode: 400, message: `Unsupported booking notification type: ${type}` };
  }

  let booking = await Booking.findById(bookingId);
  if (!booking) {
    return { success: false, statusCode: 404, message: 'Booking reservation not found.' };
  }

  const statusFieldMap = {
    booking_confirmation: 'confirmationEmail',
    payment_receipt: 'receiptEmail',
    booking_cancellation: 'cancellationEmail',
    refund_processed: 'refundEmail',
  };
  const prefix = statusFieldMap[type];

  if (booking.notifications?.[`${prefix}Status`] === 'sent') {
    return {
      success: false,
      statusCode: 409,
      message: 'This booking email has already been delivered successfully.',
    };
  }

  // Validate reservation eligibility strictly before regenerating content
  const isPaid = ['paid', 'completed'].includes(booking.paymentStatus);
  if (
    (type === 'booking_confirmation' || type === 'payment_receipt') &&
    (booking.bookingStatus !== 'confirmed' || !isPaid)
  ) {
    return {
      success: false,
      statusCode: 400,
      message: 'Cannot send confirmation or receipt for an unconfirmed/unpaid reservation.',
    };
  }
  if (type === 'booking_cancellation' && booking.bookingStatus !== 'cancelled') {
    return {
      success: false,
      statusCode: 400,
      message: 'Cannot send cancellation notice while booking is not cancelled.',
    };
  }
  if (
    type === 'refund_processed' &&
    booking.paymentStatus !== 'refunded' &&
    booking.refund?.status !== 'REFUNDED'
  ) {
    return {
      success: false,
      statusCode: 400,
      message: 'Cannot send refund confirmation before refund settlement is completed.',
    };
  }

  if (type === 'booking_confirmation' && (!booking.qrCodeDataUrl || !booking.ticketCode)) {
    const qrRes = await ensureBookingQRCode(booking._id.toString());
    if (qrRes.success && qrRes.booking) booking = qrRes.booking;
  }

  const { recipientEmail, customerName, destinationAddress, baseUrl } =
    await resolveBookingContext(booking, request);

  if (!recipientEmail) {
    return { success: false, statusCode: 400, message: 'No recipient email found for reservation.' };
  }

  let mailPayload;
  if (type === 'booking_confirmation') {
    mailPayload = buildBookingConfirmationEmail({
      booking,
      customerName,
      customerEmail: recipientEmail,
      destinationAddress,
      baseUrl,
    });
  } else if (type === 'payment_receipt') {
    mailPayload = buildPaymentReceiptEmail({
      booking,
      customerName,
      destinationAddress,
      baseUrl,
    });
  } else if (type === 'booking_cancellation') {
    mailPayload = buildBookingCancellationEmail({
      booking,
      customerName,
      customerEmail: recipientEmail,
      baseUrl,
    });
  } else {
    const resolvedRefund = booking.refund?.refundRef
      ? await Refund.findById(booking.refund.refundRef).lean().catch(() => null)
      : await Refund.findOne({ booking: booking._id, status: 'REFUNDED' }).lean().catch(() => null);
    mailPayload = buildRefundProcessedEmail({
      booking,
      refund: resolvedRefund,
      customerName,
      customerEmail: recipientEmail,
      baseUrl,
    });
  }

  let targetLogId = existingLogId;
  if (!targetLogId) {
    const latestFailedLog = await EmailLog.findOne({
      booking: booking._id,
      type,
      status: { $in: ['failed', 'pending'] },
    })
      .sort({ createdAt: -1 })
      .lean();
    if (latestFailedLog?._id) {
      targetLogId = latestFailedLog._id.toString();
      await EmailLog.findByIdAndUpdate(targetLogId, {
        $inc: { retryCount: 1 },
        $set: { lastRetryAt: new Date() },
      });
    }
  }

  const sendRes = await sendTransactionalEmail({
    type,
    to: recipientEmail,
    subject: mailPayload.subject,
    html: mailPayload.html,
    text: mailPayload.text,
    attachments: mailPayload.attachments || [],
    userId: booking.user?.toString(),
    bookingId: booking._id.toString(),
    bookingReference: booking.bookingReference,
    existingLogId: targetLogId,
    resendClient,
    forceLiveSend: true,
    metadata: { retriedByAdmin: true },
  });

  await Booking.findByIdAndUpdate(booking._id, {
    $set: {
      [`notifications.${prefix}Status`]: sendRes.status,
      [`notifications.${prefix}Id`]: sendRes.emailId,
      [`notifications.${prefix}SentAt`]: sendRes.status === 'sent' ? new Date() : null,
      [`notifications.${prefix}Error`]: sendRes.error || null,
    },
  });

  return {
    success: sendRes.success,
    statusCode: sendRes.success ? 200 : 502,
    message: sendRes.success
      ? `Email retried and delivered successfully (ID: ${sendRes.emailId}).`
      : sendRes.error || 'Email retry failed.',
    data: sendRes,
  };
}

/**
 * Safely retry an EmailLog record by ID without ever replaying password-reset secrets.
 */
export async function retryEmailLogById(logId, request = null) {
  const log = await EmailLog.findById(logId);
  if (!log) {
    return { success: false, statusCode: 404, message: 'Email log record not found.' };
  }

  if (log.status === 'sent') {
    return {
      success: false,
      statusCode: 409,
      message: 'This email log is already marked SENT and will not be duplicated.',
    };
  }

  if (log.type === 'password_reset' || log.type === 'password_reset_otp') {
    return {
      success: false,
      statusCode: 400,
      message:
        'Password reset OTPs and tokens are single-use hashed secrets and cannot be replayed by administrators. Ask the user to request a new OTP.',
    };
  }

  // Increment retry counter before re-dispatch
  await EmailLog.findByIdAndUpdate(log._id, {
    $inc: { retryCount: 1 },
    $set: { lastRetryAt: new Date() },
  });

  if (
    log.booking &&
    ['booking_confirmation', 'payment_receipt', 'booking_cancellation', 'refund_processed'].includes(log.type)
  ) {
    return retryBookingNotification(log.booking.toString(), log.type, request, log._id.toString());
  }

  const baseUrl = resolveFrontendBaseUrl(request);
  const userDoc = log.user
    ? await User.findById(log.user).select('name email role').lean().catch(() => null)
    : await User.findOne({ email: log.recipient }).select('name email role').lean().catch(() => null);

  let mailPayload;
  if (log.type === 'welcome') {
    mailPayload = buildWelcomeEmail({
      name: userDoc?.name || 'Visitor',
      email: log.recipient,
      role: userDoc?.role || 'visitor',
      baseUrl,
    });
  } else if (log.type === 'password_changed') {
    mailPayload = buildPasswordChangedEmail({
      name: userDoc?.name || 'Visitor',
      email: log.recipient,
      changedAt: log.createdAt || new Date(),
      method: log.metadata?.method || 'Account Update',
      baseUrl,
    });
  } else {
    return {
      success: false,
      statusCode: 400,
      message: `Retry is not supported for log type "${log.type}".`,
    };
  }

  const sendRes = await sendTransactionalEmail({
    type: log.type,
    to: log.recipient,
    subject: mailPayload.subject,
    html: mailPayload.html,
    text: mailPayload.text,
    userId: userDoc?._id?.toString() || log.user?.toString() || null,
    existingLogId: log._id.toString(),
    forceLiveSend: true,
    metadata: { ...log.metadata, retriedByAdmin: true },
  });

  return {
    success: sendRes.success,
    statusCode: sendRes.success ? 200 : 502,
    message: sendRes.success
      ? `Email delivered on retry (Resend ID: ${sendRes.emailId}).`
      : sendRes.error || 'Email retry failed.',
    data: sendRes,
  };
}
