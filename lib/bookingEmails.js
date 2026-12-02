import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { ensureBookingQRCode } from './tickets.js';
import { getLiveSiteBySlug } from './sites.js';
import { resolveFrontendBaseUrl, sendTransactionalEmail } from './email.js';
import {
  buildBookingConfirmationEmail,
  buildPaymentReceiptEmail,
} from './emailTemplates.js';

/**
 * Atomically send Booking Confirmation & Payment Receipt emails after verified payment confirmation.
 * Guarantees idempotency so concurrent payment verify polls and Cashfree webhooks never send duplicates,
 * and ensures email delivery failures never fail payment settlement.
 *
 * @param {string} bookingId
 * @param {Request} [request]
 * @returns {Promise<{ confirmation: Object|null, receipt: Object|null }>}
 */
export async function sendPostPaymentBookingEmails(bookingId, request = null) {
  const results = { confirmation: null, receipt: null };
  if (!bookingId) return results;

  try {
    const initialBooking = await Booking.findById(bookingId);
    if (!initialBooking) return results;

    const isPaid = ['paid', 'completed'].includes(initialBooking.paymentStatus);
    if (initialBooking.bookingStatus !== 'confirmed' || !isPaid) {
      return results;
    }

    // Ensure QR code and ticketCode exist on the confirmed database record
    let hydratedBooking = initialBooking;
    if (!hydratedBooking.qrCodeDataUrl || !hydratedBooking.ticketCode) {
      const qrRes = await ensureBookingQRCode(hydratedBooking._id.toString());
      if (qrRes.success && qrRes.booking) {
        hydratedBooking = qrRes.booking;
      }
    }

    // Fetch registered user account for recipient address and full name
    const registeredUser = await User.findById(hydratedBooking.user).select('name email').lean();
    const recipientEmail =
      registeredUser?.email || hydratedBooking.visitorDetails?.primaryEmail;
    const customerName =
      hydratedBooking.visitorDetails?.primaryName ||
      registeredUser?.name ||
      'Valued Visitor';

    if (!recipientEmail) {
      return results;
    }

    // Resolve destination address from live site record or stored siteLocation
    const liveSite = await getLiveSiteBySlug(hydratedBooking.heritageSite).catch(() => null);
    const destinationAddress =
      hydratedBooking.siteLocation ||
      (liveSite
        ? [liveSite.location, liveSite.state, liveSite.country || 'India']
            .filter(Boolean)
            .join(', ')
        : 'India');

    const baseUrl = resolveFrontendBaseUrl(request);

    // 1. Atomic claim for Booking Confirmation Email
    const confirmationClaim = await Booking.findOneAndUpdate(
      {
        _id: hydratedBooking._id,
        bookingStatus: 'confirmed',
        paymentStatus: { $in: ['paid', 'completed'] },
        'notifications.confirmationEmailStatus': { $nin: ['sending', 'sent', 'skipped'] },
      },
      { $set: { 'notifications.confirmationEmailStatus': 'sending' } },
      { new: true }
    );

    if (confirmationClaim) {
      const { subject, html, text, attachments } = buildBookingConfirmationEmail({
        booking: hydratedBooking,
        customerName,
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
        'notifications.receiptEmailStatus': { $nin: ['sending', 'sent', 'skipped'] },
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
