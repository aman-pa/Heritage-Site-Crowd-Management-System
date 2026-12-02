/**
 * ANVAYA Production Transactional Email Templates
 * Matches ANVAYA's editorial heritage palette (Forest Green #1B4332, Ivory #FAF7F0, Gold #C9A227)
 * and safely escapes all dynamic user/database values against HTML injection.
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDateTime(dateInput) {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }) + ' IST';
}

function renderEmailShell({ title, subtitle, preheader, baseUrl, bodyHtml }) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const logoUrl = `${cleanBase}/images/anvaya-logo.png`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F1E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1F2421;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F1E8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2D9C5;box-shadow:0 4px 20px rgba(27,67,50,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#1E251E;padding:28px 32px;border-bottom:4px solid #C9A227;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-right:14px;vertical-align:middle;">
                          <img src="${escapeHtml(logoUrl)}" alt="ANVAYA" width="44" height="44" style="display:block;border-radius:10px;background:#FAF7F0;border:1px solid rgba(201,162,39,0.5);" />
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="font-size:20px;font-weight:700;letter-spacing:2.5px;color:#FFFFFF;font-family:Georgia,serif;">ANVAYA</div>
                          <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#D4B456;margin-top:2px;">Where Heritage Connects Generations</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                ${subtitle ? `<tr><td style="padding-top:16px;"><div style="font-size:12px;color:#D8D0BE;font-weight:600;letter-spacing:0.5px;">${escapeHtml(subtitle)}</div></td></tr>` : ''}
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF7F0;padding:20px 32px;border-top:1px solid #E8DFCE;font-size:11px;color:#6E6A61;line-height:1.6;">
              <div style="font-weight:600;color:#1B4332;margin-bottom:4px;">ANVAYA — Smart Heritage Crowd Management &amp; Ticketing Portal</div>
              <div>Preserving India's architectural monuments through intelligent timed entry management.</div>
              <div style="margin-top:8px;">Need assistance? Visit <a href="${escapeHtml(cleanBase)}" style="color:#1B4332;text-decoration:underline;">${escapeHtml(cleanBase)}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Password Reset Email Template
 */
export function buildPasswordResetEmail({ name, resetUrl, expiresInMinutes = 20, baseUrl }) {
  const safeName = escapeHtml(name || 'Visitor');
  const safeResetUrl = escapeHtml(resetUrl);
  const subject = 'Reset Your ANVAYA Account Password';

  const bodyHtml = `
    <h1 style="margin:0 0 12px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Password Reset Request</h1>
    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      We received a request to reset the password for your ANVAYA account. Click the button below to choose a new password.
    </p>

    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#1B4332;">
          <a href="${safeResetUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
            Reset Password
          </a>
        </td>
      </tr>
    </table>

    <div style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:10px;padding:14px 16px;margin:20px 0;font-size:12px;color:#4B524D;line-height:1.6;">
      <div><strong>Link Expiration:</strong> This password reset link is single-use and will expire automatically in <strong>${escapeHtml(expiresInMinutes)} minutes</strong>.</div>
      <div style="margin-top:8px;word-break:break-all;">If the button above does not open, copy and paste this URL into your browser:<br/><a href="${safeResetUrl}" style="color:#1B4332;">${safeResetUrl}</a></div>
    </div>

    <div style="background-color:#FFF5F5;border:1px solid #FECACA;border-radius:10px;padding:14px 16px;margin-top:20px;font-size:12px;color:#991B1B;line-height:1.5;">
      <strong>Security Notice:</strong> If you did not request a password reset, please ignore this email or sign in immediately to review your account security. Your current password remains unchanged unless you complete the reset link above.
    </div>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: 'Account Security Notification',
    preheader: `Reset your ANVAYA password within ${expiresInMinutes} minutes.`,
    baseUrl,
    bodyHtml,
  });

  const text = [
    'ANVAYA - Password Reset Request',
    '',
    `Hello ${name || 'Visitor'},`,
    '',
    'We received a request to reset the password for your ANVAYA account.',
    `Use this link to reset your password (valid for ${expiresInMinutes} minutes, single-use):`,
    resetUrl,
    '',
    'Security Notice: If you did not request this password reset, you can safely ignore this message.',
  ].join('\n');

  return { subject, html, text };
}

/**
 * Extract raw PNG buffer from a base64 `data:image/png;base64,...` QR Data URL.
 */
export function extractQrAttachment(qrCodeDataUrl, bookingReference) {
  if (!qrCodeDataUrl || typeof qrCodeDataUrl !== 'string') return null;
  const match = qrCodeDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const contentType = match[1];
  const contentBuffer = Buffer.from(match[2], 'base64');
  if (!contentBuffer.length) return null;

  return {
    filename: `${bookingReference || 'anvaya-pass'}-qr.png`,
    content: contentBuffer,
    contentType,
    contentId: 'ticket-qr',
  };
}

/**
 * 2. Booking Confirmation Email Template (with verified DB data + embedded CID QR code)
 */
export function buildBookingConfirmationEmail({ booking, customerName, destinationAddress, baseUrl }) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const ticketUrl = `${cleanBase}/tickets/${encodeURIComponent(booking.bookingReference)}`;
  const qrAttachment = extractQrAttachment(booking.qrCodeDataUrl, booking.bookingReference);

  const transactionId =
    booking.payment?.cfPaymentId ||
    booking.payment?.bankReference ||
    booking.payment?.transactionId ||
    booking.payment?.cashfreeOrderId ||
    'Verified';

  const confirmedAt = formatDateTime(booking.payment?.paidAt || booking.payment?.paymentTime || booking.updatedAt);
  const slotText = booking.timeSlot
    ? `${booking.timeSlot.startTime} – ${booking.timeSlot.endTime}${booking.timeSlot.slotLabel ? ` (${booking.timeSlot.slotLabel})` : ''}`
    : 'Scheduled Slot';

  const subject = `Booking Confirmed: ${booking.siteName} (${booking.bookingReference}) | ANVAYA`;

  const ticketRowsHtml = (booking.tickets || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #EFE9DC;font-size:13px;color:#1F2421;">${escapeHtml(item.categoryName || item.category)}</td>
        <td align="center" style="padding:8px 10px;border-bottom:1px solid #EFE9DC;font-size:13px;color:#4B524D;">${escapeHtml(item.quantity)}</td>
        <td align="right" style="padding:8px 10px;border-bottom:1px solid #EFE9DC;font-size:13px;color:#4B524D;">${item.unitPrice === 0 ? 'FREE' : formatInr(item.unitPrice)}</td>
        <td align="right" style="padding:8px 10px;border-bottom:1px solid #EFE9DC;font-size:13px;font-weight:600;color:#1F2421;">${item.subtotal === 0 ? 'FREE' : formatInr(item.subtotal)}</td>
      </tr>`
    )
    .join('');

  const qrBlockHtml = qrAttachment
    ? `
      <div style="text-align:center;background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:20px;margin:24px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;color:#1B4332;margin-bottom:10px;">Official Scannable Gate Entry QR Pass</div>
        <img src="cid:ticket-qr" alt="Ticket QR Code for ${escapeHtml(booking.bookingReference)}" width="180" height="180" style="display:block;margin:0 auto;border:6px solid #FFFFFF;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);" />
        <div style="font-family:monospace;font-size:13px;font-weight:700;color:#1F2421;margin-top:10px;">Ticket ID: ${escapeHtml(booking.ticketCode || 'ISSUED')}</div>
        <div style="font-size:11px;color:#6E6A61;margin-top:4px;">Present this QR code at the heritage entry gate for verification.</div>
      </div>`
    : `
      <div style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin:24px 0;font-size:12px;color:#4B524D;text-align:center;">
        <strong>Ticket ID:</strong> ${escapeHtml(booking.ticketCode || 'ISSUED')} — Access your scannable QR pass online via the link below.
      </div>`;

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Reservation Confirmed
    </div>
    <h1 style="margin:0 0 10px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Your Digital Heritage Pass is Ready</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Dear <strong>${escapeHtml(customerName)}</strong>, your timed entry reservation for <strong>${escapeHtml(booking.siteName)}</strong> has been confirmed after payment verification.
    </p>

    <!-- Key Details Grid -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Booking Reference</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1B4332;">${escapeHtml(booking.bookingReference)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Ticket ID</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1F2421;">${escapeHtml(booking.ticketCode || 'N/A')}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Heritage Destination</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.siteName)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Destination Address</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(destinationAddress)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Visit Date</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.visitDate)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Time Slot</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(slotText)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Number of Visitors</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.totalTickets)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Confirmation Date</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(confirmedAt)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Payment Status</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;color:#065F46;">${escapeHtml((booking.paymentStatus || 'completed').toUpperCase())}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Transaction ID</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(transactionId)}</td>
      </tr>
    </table>

    <!-- Ticket Breakdown -->
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;color:#6E6A61;margin-bottom:8px;">Visitor Tariff Breakdown</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #EFE9DC;border-radius:10px;overflow:hidden;margin-bottom:16px;">
      <thead>
        <tr style="background-color:#FAF7F0;">
          <th align="left" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Category</th>
          <th align="center" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Qty</th>
          <th align="right" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Unit Price</th>
          <th align="right" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${ticketRowsHtml}
      </tbody>
      <tfoot>
        <tr style="background-color:#F5F1E8;">
          <td colspan="3" style="padding:10px;font-size:13px;font-weight:700;color:#1F2421;">Total Booking Amount</td>
          <td align="right" style="padding:10px;font-size:15px;font-weight:700;color:#1B4332;">${escapeHtml(formatInr(booking.totalAmount))}</td>
        </tr>
      </tfoot>
    </table>

    ${qrBlockHtml}

    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:24px 0 8px 0;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#1B4332;">
          <a href="${escapeHtml(ticketUrl)}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
            Download / View Digital Ticket Pass
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: `Official Booking Confirmation • ${booking.bookingReference}`,
    preheader: `Confirmed pass for ${booking.siteName} on ${booking.visitDate}. Ref: ${booking.bookingReference}`,
    baseUrl,
    bodyHtml,
  });

  const text = [
    `ANVAYA - Booking Confirmation (${booking.bookingReference})`,
    '',
    `Dear ${customerName},`,
    `Your reservation for ${booking.siteName} is confirmed.`,
    `Booking Reference: ${booking.bookingReference}`,
    `Ticket ID: ${booking.ticketCode || 'ISSUED'}`,
    `Destination: ${booking.siteName} (${destinationAddress})`,
    `Visit Date: ${booking.visitDate}`,
    `Time Slot: ${slotText}`,
    `Visitors: ${booking.totalTickets}`,
    `Total Amount: ${formatInr(booking.totalAmount)}`,
    `Payment Status: ${(booking.paymentStatus || 'completed').toUpperCase()}`,
    `Transaction ID: ${transactionId}`,
    `Confirmation Date: ${confirmedAt}`,
    '',
    `View / Download Digital Pass: ${ticketUrl}`,
  ].join('\n');

  return {
    subject,
    html,
    text,
    attachments: qrAttachment ? [qrAttachment] : [],
  };
}

/**
 * 3. Separate Payment Receipt Email Template
 */
export function buildPaymentReceiptEmail({ booking, customerName, destinationAddress, baseUrl }) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const ticketUrl = `${cleanBase}/tickets/${encodeURIComponent(booking.bookingReference)}`;

  const transactionId =
    booking.payment?.cfPaymentId ||
    booking.payment?.bankReference ||
    booking.payment?.transactionId ||
    booking.payment?.cashfreeOrderId ||
    'Verified';

  const gatewayOrderId = booking.payment?.cashfreeOrderId || booking.payment?.gatewayOrderId || 'N/A';
  const paymentMethod = (
    booking.payment?.paymentMethod ||
    booking.paymentMethod ||
    'Cashfree Gateway'
  ).toUpperCase();
  const paymentDate = formatDateTime(booking.payment?.paymentTime || booking.payment?.paidAt || booking.updatedAt);
  const amountPaid = formatInr(booking.payment?.paymentAmount ?? booking.totalAmount);

  const subject = `Payment Receipt: ${amountPaid} for ${booking.bookingReference} | ANVAYA`;

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#EFF6FF;border:1px solid #BFDBFE;color:#1E40AF;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Payment Receipt
    </div>
    <h1 style="margin:0 0 10px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Payment Successfully Received</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${escapeHtml(customerName)}</strong>, thank you for your payment. Here is your official transaction receipt from ANVAYA.
    </p>

    <div style="background-color:#1E251E;color:#FFFFFF;border-radius:12px;padding:20px;text-align:center;margin-bottom:20px;border:1px solid #C9A227;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#D4B456;">Amount Paid</div>
      <div style="font-size:30px;font-weight:700;font-family:Georgia,serif;color:#FFFFFF;margin-top:4px;">${escapeHtml(amountPaid)}</div>
      <div style="font-size:11px;color:#D8D0BE;margin-top:4px;">Status: ${escapeHtml((booking.paymentStatus || 'completed').toUpperCase())}</div>
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Transaction ID</td>
        <td style="padding:6px 0;font-size:12px;font-weight:700;font-family:monospace;color:#1F2421;">${escapeHtml(transactionId)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Gateway Order ID</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(gatewayOrderId)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Payment Method</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(paymentMethod)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Payment Status</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;color:#065F46;">${escapeHtml((booking.paymentStatus || 'completed').toUpperCase())}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Payment Date &amp; Time</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(paymentDate)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Booking Reference</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1B4332;">${escapeHtml(booking.bookingReference)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Heritage Destination</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.siteName)} — ${escapeHtml(destinationAddress)}</td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:20px 0 8px 0;">
      <tr>
        <td align="center" style="border-radius:10px;border:1px solid #1B4332;background-color:#FFFFFF;">
          <a href="${escapeHtml(ticketUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:13px;font-weight:700;color:#1B4332;text-decoration:none;">
            Open Booking Pass &amp; Details
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: `Official Payment Receipt • ${booking.bookingReference}`,
    preheader: `Payment receipt for ${amountPaid} (${booking.bookingReference})`,
    baseUrl,
    bodyHtml,
  });

  const text = [
    `ANVAYA - Payment Receipt (${booking.bookingReference})`,
    '',
    `Hello ${customerName},`,
    `Transaction ID: ${transactionId}`,
    `Gateway Order ID: ${gatewayOrderId}`,
    `Payment Method: ${paymentMethod}`,
    `Payment Amount: ${amountPaid}`,
    `Payment Status: ${(booking.paymentStatus || 'completed').toUpperCase()}`,
    `Payment Date & Time: ${paymentDate}`,
    `Booking Reference: ${booking.bookingReference}`,
    `Destination: ${booking.siteName} (${destinationAddress})`,
    '',
    `View Booking Pass: ${ticketUrl}`,
  ].join('\n');

  return { subject, html, text };
}
