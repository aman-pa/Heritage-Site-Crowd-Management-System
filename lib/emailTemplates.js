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
 * 1. Password Reset 6-Digit Email OTP Template
 */
export function buildPasswordResetOtpEmail({ name, otp, expiresInMinutes = 5, baseUrl }) {
  const safeName = escapeHtml(name || 'Visitor');
  const cleanOtp = String(otp || '').trim();
  const safeOtp = escapeHtml(cleanOtp);
  const spacedOtp = escapeHtml(cleanOtp.split('').join(' '));
  const subject = 'ANVAYA – Your Password Reset Verification Code';

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#FAF7F0;border:1px solid #C9A227;color:#1B4332;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Password Recovery Verification
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Verify Your Email Address</h1>
    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      We received a request to reset the password for your ANVAYA account. Enter the 6-digit verification code below on the verification screen to continue.
    </p>

    <div style="background-color:#1E251E;border:2px solid #C9A227;border-radius:14px;padding:24px 16px;text-align:center;margin:24px 0;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.8px;color:#D4B456;font-weight:700;margin-bottom:10px;">
        One-Time Verification Code (OTP)
      </div>
      <div style="font-family:'Courier New',Courier,monospace;font-size:36px;font-weight:700;letter-spacing:8px;color:#FFFFFF;line-height:1.2;" aria-label="Verification code ${safeOtp}">
        ${spacedOtp}
      </div>
      <div style="font-size:12px;color:#D8D0BE;margin-top:10px;">
        Valid for <strong>${escapeHtml(expiresInMinutes)} minutes</strong> • Single-use code
      </div>
    </div>

    <div style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:10px;padding:14px 16px;margin:20px 0;font-size:12px;color:#4B524D;line-height:1.6;">
      <div><strong>Expiration Notice:</strong> This 6-digit OTP expires automatically in <strong>${escapeHtml(expiresInMinutes)} minutes</strong> and will become invalid immediately once used or if a new code is requested.</div>
    </div>

    <div style="background-color:#FFF5F5;border:1px solid #FECACA;border-radius:10px;padding:14px 16px;margin-top:20px;font-size:12px;color:#991B1B;line-height:1.6;">
      <strong>Security Warning:</strong> Never share this verification code with anyone. ANVAYA staff and support teams will never ask you for your OTP. If you did not request a password reset, please ignore this message and review your account security.
    </div>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: 'Account Security Verification Code',
    preheader: `Your ANVAYA password reset verification code is valid for ${expiresInMinutes} minutes.`,
    baseUrl,
    bodyHtml,
  });

  const text = [
    'ANVAYA - Your Password Reset Verification Code',
    '',
    `Hello ${name || 'Visitor'},`,
    '',
    'We received a request to reset the password for your ANVAYA account.',
    `Your 6-digit verification code (OTP): ${cleanOtp}`,
    '',
    `Expiration Notice: This verification code expires in ${expiresInMinutes} minutes and is single-use.`,
    'Security Warning: Never share this code with anyone. If you did not request a password reset, please ignore this email.',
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
export function buildBookingConfirmationEmail({
  booking,
  customerName,
  customerEmail,
  destinationAddress,
  baseUrl,
}) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const viewBookingUrl = `${cleanBase}/booking/confirmation/${encodeURIComponent(booking.bookingReference)}`;
  const downloadTicketUrl = `${cleanBase}/tickets/${encodeURIComponent(booking.bookingReference)}`;
  const qrAttachment = extractQrAttachment(booking.qrCodeDataUrl, booking.bookingReference);
  const resolvedEmail = customerEmail || booking.visitorDetails?.primaryEmail || '';

  const transactionId =
    booking.payment?.cfPaymentId ||
    booking.payment?.bankReference ||
    booking.payment?.transactionId ||
    booking.payment?.cashfreeOrderId ||
    'Verified';

  const paymentMethodRaw =
    booking.payment?.paymentMethod ||
    (booking.paymentMethod && booking.paymentMethod !== 'none' ? booking.paymentMethod : '');
  const paymentMethodLabel = paymentMethodRaw ? String(paymentMethodRaw).toUpperCase() : '';

  const paymentDateTime = formatDateTime(
    booking.payment?.paymentTime || booking.payment?.paidAt || booking.updatedAt
  );
  const amountPaid = formatInr(booking.payment?.paymentAmount ?? booking.totalAmount);
  const paymentStatusLabel = (booking.paymentStatus || 'completed').toUpperCase();
  const slotText = booking.timeSlot
    ? `${booking.timeSlot.startTime} – ${booking.timeSlot.endTime}${booking.timeSlot.slotLabel ? ` (${booking.timeSlot.slotLabel})` : ''}`
    : 'Scheduled Slot';

  const subject = 'ANVAYA – Your Heritage Site Booking Is Confirmed!';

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
      <div style="text-align:center;background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:20px;margin:20px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;color:#1B4332;margin-bottom:10px;">Official Scannable Gate Entry QR Pass</div>
        <img src="cid:ticket-qr" alt="Ticket QR Code for ${escapeHtml(booking.bookingReference)}" width="180" height="180" style="display:block;margin:0 auto;border:6px solid #FFFFFF;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);" />
        <div style="font-family:monospace;font-size:13px;font-weight:700;color:#1F2421;margin-top:10px;">Ticket ID: ${escapeHtml(booking.ticketCode || 'ISSUED')}</div>
        <div style="font-size:11px;color:#6E6A61;margin-top:4px;">Present this QR pass at the heritage site gate turnstile for entry verification.</div>
      </div>`
    : `
      <div style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin:20px 0;font-size:12px;color:#4B524D;text-align:center;">
        <strong>Ticket ID:</strong> ${escapeHtml(booking.ticketCode || 'ISSUED')} — Access your scannable QR pass online via Download Ticket below.
      </div>`;

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Booking Confirmed
    </div>
    <h1 style="margin:0 0 10px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Your Heritage Site Booking Is Confirmed</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Dear <strong>${escapeHtml(customerName)}</strong>, your timed entry reservation for <strong>${escapeHtml(booking.siteName)}</strong> is confirmed following verified payment settlement.
    </p>

    <!-- Customer Details -->
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;color:#6E6A61;margin-bottom:6px;">Customer Details</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;width:44%;">Customer Name</td>
        <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(customerName)}</td>
      </tr>
      ${
        resolvedEmail
          ? `<tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Registered Email</td>
        <td style="padding:5px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(resolvedEmail)}</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Booking Reference ID</td>
        <td style="padding:5px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1B4332;">${escapeHtml(booking.bookingReference)}</td>
      </tr>
    </table>

    <!-- Destination Details -->
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;color:#6E6A61;margin-bottom:6px;">Destination Details</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;width:44%;">Heritage Site</td>
        <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.siteName)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Destination Address</td>
        <td style="padding:5px 0;font-size:13px;color:#1F2421;">${escapeHtml(destinationAddress)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Visit Date</td>
        <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.visitDate)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Entry Time Slot</td>
        <td style="padding:5px 0;font-size:13px;color:#1F2421;">${escapeHtml(slotText)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Number of Visitors</td>
        <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.totalTickets)}</td>
      </tr>
    </table>

    <!-- Ticket Details -->
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;color:#6E6A61;margin-bottom:6px;">Ticket Details (Ticket ID: ${escapeHtml(booking.ticketCode || 'ISSUED')})</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #EFE9DC;border-radius:10px;overflow:hidden;margin-bottom:16px;">
      <thead>
        <tr style="background-color:#FAF7F0;">
          <th align="left" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Category</th>
          <th align="center" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Qty</th>
          <th align="right" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Ticket Price</th>
          <th align="right" style="padding:8px 10px;font-size:11px;color:#6E6A61;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${ticketRowsHtml}
      </tbody>
      <tfoot>
        <tr style="background-color:#F5F1E8;">
          <td colspan="3" style="padding:10px;font-size:13px;font-weight:700;color:#1F2421;">Total Ticket Amount</td>
          <td align="right" style="padding:10px;font-size:15px;font-weight:700;color:#1B4332;">${escapeHtml(formatInr(booking.totalAmount))}</td>
        </tr>
      </tfoot>
    </table>

    ${qrBlockHtml}

    <!-- Ticket Verification Instructions -->
    <div style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:10px;padding:14px 16px;margin-bottom:18px;font-size:12px;color:#3E4440;line-height:1.6;">
      <div style="font-weight:700;color:#1B4332;margin-bottom:6px;">Ticket Verification Instructions</div>
      <ul style="margin:0;padding-left:18px;">
        <li>Present the embedded QR code or Ticket ID (<strong>${escapeHtml(booking.ticketCode || 'ISSUED')}</strong>) at the monument entry turnstile.</li>
        <li>Carry a valid original government photo ID matching your booking details.</li>
        <li>Arrive at least 15 minutes prior to your selected entry slot (<strong>${escapeHtml(slotText)}</strong>).</li>
        <li>This digital pass is valid strictly for the scheduled visit date, slot, and admitted visitor count.</li>
      </ul>
    </div>

    <!-- Payment Details -->
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;color:#6E6A61;margin-bottom:6px;">Payment Details</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:14px 16px;margin-bottom:22px;">
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;width:44%;">Payment Status</td>
        <td style="padding:5px 0;font-size:13px;font-weight:700;color:#065F46;">${escapeHtml(paymentStatusLabel)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Transaction ID</td>
        <td style="padding:5px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(transactionId)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Payment Date &amp; Time</td>
        <td style="padding:5px 0;font-size:13px;color:#1F2421;">${escapeHtml(paymentDateTime)}</td>
      </tr>
      <tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Total Amount Paid</td>
        <td style="padding:5px 0;font-size:13px;font-weight:700;color:#1B4332;">${escapeHtml(amountPaid)}</td>
      </tr>
      ${
        paymentMethodLabel
          ? `<tr>
        <td style="padding:5px 0;font-size:12px;color:#6E6A61;">Payment Method</td>
        <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(paymentMethodLabel)}</td>
      </tr>`
          : ''
      }
    </table>

    <!-- Ticket Access Actions -->
    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:20px 0 8px 0;">
      <tr>
        <td align="center">
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr>
              <td style="padding:4px 6px;">
                <a href="${escapeHtml(viewBookingUrl)}" target="_blank" style="display:inline-block;padding:13px 22px;font-size:13px;font-weight:700;color:#1B4332;background-color:#FFFFFF;border:1px solid #1B4332;text-decoration:none;border-radius:10px;">
                  View Booking
                </a>
              </td>
              <td style="padding:4px 6px;">
                <a href="${escapeHtml(downloadTicketUrl)}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:13px;font-weight:700;color:#FFFFFF;background-color:#1B4332;text-decoration:none;border-radius:10px;">
                  Download Ticket
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: `Official Booking Confirmation • ${booking.bookingReference}`,
    preheader: `Confirmed pass for ${booking.siteName} on ${booking.visitDate}. Ref: ${booking.bookingReference}`,
    baseUrl: cleanBase,
    bodyHtml,
  });

  const ticketLines = (booking.tickets || []).map(
    (item) =>
      `- ${item.categoryName || item.category} x ${item.quantity} (${
        item.unitPrice === 0 ? 'FREE' : formatInr(item.unitPrice)
      } each) = ${item.subtotal === 0 ? 'FREE' : formatInr(item.subtotal)}`
  );

  const text = [
    'ANVAYA - Your Heritage Site Booking Is Confirmed!',
    '',
    `Dear ${customerName},`,
    `Your reservation for ${booking.siteName} is confirmed.`,
    '',
    'CUSTOMER DETAILS',
    `Customer Name: ${customerName}`,
    ...(resolvedEmail ? [`Registered Email: ${resolvedEmail}`] : []),
    `Booking Reference: ${booking.bookingReference}`,
    '',
    'DESTINATION DETAILS',
    `Heritage Site: ${booking.siteName}`,
    `Location/Address: ${destinationAddress}`,
    `Visit Date: ${booking.visitDate}`,
    `Entry Time Slot: ${slotText}`,
    `Number of Visitors: ${booking.totalTickets}`,
    '',
    'TICKET DETAILS',
    `Ticket ID: ${booking.ticketCode || 'ISSUED'}`,
    ...ticketLines,
    `Total Ticket Amount: ${formatInr(booking.totalAmount)}`,
    '',
    'TICKET VERIFICATION INSTRUCTIONS',
    '- Present your QR code pass and Ticket ID at the heritage site gate turnstile.',
    '- Carry original government photo identification.',
    `- Arrive 15 minutes before your selected slot (${slotText}).`,
    '',
    'PAYMENT DETAILS',
    `Payment Status: ${paymentStatusLabel}`,
    `Transaction ID: ${transactionId}`,
    `Payment Date & Time: ${paymentDateTime}`,
    `Total Amount Paid: ${amountPaid}`,
    ...(paymentMethodLabel ? [`Payment Method: ${paymentMethodLabel}`] : []),
    '',
    `View Booking: ${viewBookingUrl}`,
    `Download Ticket: ${downloadTicketUrl}`,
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

/**
 * 4. Welcome Email Template (New Visitor Account Registration)
 */
export function buildWelcomeEmail({ name, email, role = 'visitor', baseUrl }) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const safeName = escapeHtml(name || 'Visitor');
  const safeEmail = escapeHtml(email || '');
  const exploreUrl = `${cleanBase}/explore`;
  const dashboardUrl = `${cleanBase}/dashboard`;
  const subject = 'Welcome to ANVAYA Heritage Tourism Portal';

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Account Registered
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Welcome to ANVAYA</h1>
    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${safeName}</strong>, your ANVAYA visitor account has been created successfully.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Account Holder</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${safeName}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Registered Email</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${safeEmail}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Access Role</td>
        <td style="padding:6px 0;font-size:12px;font-weight:700;text-transform:uppercase;color:#1B4332;">${escapeHtml(role)}</td>
      </tr>
    </table>

    <p style="margin:0 0 20px 0;font-size:13px;line-height:1.6;color:#4B524D;">
      You can now explore India's monuments, check real-time crowd capacity windows, book timed-entry e-tickets, and download verified QR gate passes directly from your dashboard.
    </p>

    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;">
      <tr>
        <td style="padding-right:12px;">
          <a href="${escapeHtml(dashboardUrl)}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:13px;font-weight:700;color:#FFFFFF;background-color:#1B4332;text-decoration:none;border-radius:10px;">
            Open Visitor Dashboard
          </a>
        </td>
        <td>
          <a href="${escapeHtml(exploreUrl)}" target="_blank" style="display:inline-block;padding:12px 22px;font-size:13px;font-weight:700;color:#1B4332;background-color:#FFFFFF;border:1px solid #1B4332;text-decoration:none;border-radius:10px;">
            Explore Monuments
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: 'Official Account Onboarding',
    preheader: 'Your ANVAYA visitor account is active.',
    baseUrl: cleanBase,
    bodyHtml,
  });

  const text = [
    'ANVAYA - Welcome to the Heritage Crowd Management Portal',
    '',
    `Hello ${name || 'Visitor'},`,
    'Your ANVAYA account has been created successfully.',
    `Registered Email: ${email || ''}`,
    '',
    `Open Dashboard: ${dashboardUrl}`,
    `Explore Monuments: ${exploreUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * 5. Password Changed Security Notification Email Template
 */
export function buildPasswordChangedEmail({
  name,
  email,
  changedAt = new Date(),
  method = 'Password Reset',
  baseUrl,
}) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const loginUrl = `${cleanBase}/login`;
  const forgotUrl = `${cleanBase}/forgot-password`;
  const subject = 'Security Alert: Your ANVAYA Password Was Updated';

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#FEF3C7;border:1px solid #FDE68A;color:#92400E;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Security Notification
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Your Password Has Been Changed</h1>
    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${escapeHtml(name || 'Visitor')}</strong>, this is a confirmation that the password for your ANVAYA account was updated.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Account Email</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(email || '')}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Update Method</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(method)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Date &amp; Time</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(formatDateTime(changedAt))}</td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#1B4332;">
          <a href="${escapeHtml(loginUrl)}" target="_blank" style="display:inline-block;padding:13px 26px;font-size:13px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
            Sign In to ANVAYA
          </a>
        </td>
      </tr>
    </table>

    <div style="background-color:#FFF5F5;border:1px solid #FECACA;border-radius:10px;padding:14px 16px;margin-top:20px;font-size:12px;color:#991B1B;line-height:1.5;">
      <strong>Did you not authorize this change?</strong> Immediately reset your password via <a href="${escapeHtml(forgotUrl)}" style="color:#991B1B;font-weight:700;">Forgot Password</a> and contact ANVAYA heritage administration.
    </div>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: 'Account Security Audit Alert',
    preheader: 'Your ANVAYA account password was updated.',
    baseUrl: cleanBase,
    bodyHtml,
  });

  const text = [
    'ANVAYA - Security Alert: Password Updated',
    '',
    `Hello ${name || 'Visitor'},`,
    'Your ANVAYA account password was updated.',
    `Account: ${email || ''}`,
    `Method: ${method}`,
    `Time: ${formatDateTime(changedAt)}`,
    '',
    `Sign In: ${loginUrl}`,
    `If you did not make this change, reset immediately at: ${forgotUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * 6. Booking Cancellation Email Template
 */
export function buildBookingCancellationEmail({
  booking,
  customerName,
  customerEmail,
  baseUrl,
}) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const ticketUrl = `${cleanBase}/tickets/${encodeURIComponent(booking.bookingReference)}`;
  const resolvedEmail = customerEmail || booking.visitorDetails?.primaryEmail || '';
  const cancelledAt = formatDateTime(booking.cancellation?.cancelledAt || booking.updatedAt);
  const reason =
    booking.cancellation?.cancellationReason ||
    booking.cancellation?.reason ||
    'Cancelled upon request';
  const refundStatusLabel = (booking.cancellation?.refundStatus || 'none')
    .replace(/_/g, ' ')
    .toUpperCase();
  const refundAmount = Number(booking.cancellation?.refundAmount || 0);
  const subject = `Booking Cancelled: ${booking.siteName} (${booking.bookingReference}) | ANVAYA`;

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#FFF1F2;border:1px solid #FECDD3;color:#9F1239;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Reservation Cancelled
    </div>
    <h1 style="margin:0 0 10px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Reservation Cancellation Confirmed</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${escapeHtml(customerName)}</strong>, your reservation for <strong>${escapeHtml(booking.siteName)}</strong> has been cancelled and its time-slot capacity has been released.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Booking Reference</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1F2421;">${escapeHtml(booking.bookingReference)}</td>
      </tr>
      ${
        resolvedEmail
          ? `<tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Registered Email</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(resolvedEmail)}</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Heritage Destination</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.siteName)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Scheduled Date</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(booking.visitDate)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Visitors Released</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(booking.totalTickets)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Cancelled At</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(cancelledAt)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Cancellation Reason</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(reason)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Refund Status</td>
        <td style="padding:6px 0;font-size:12px;font-weight:700;color:#1F2421;">${escapeHtml(refundStatusLabel)}${refundAmount > 0 ? ` (${escapeHtml(formatInr(refundAmount))})` : ''}</td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:20px 0 8px 0;">
      <tr>
        <td align="center" style="border-radius:10px;border:1px solid #1B4332;background-color:#FFFFFF;">
          <a href="${escapeHtml(ticketUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:13px;font-weight:700;color:#1B4332;text-decoration:none;">
            View Voided Reservation Record
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: `Cancellation Notice • ${booking.bookingReference}`,
    preheader: `Reservation ${booking.bookingReference} for ${booking.siteName} has been cancelled.`,
    baseUrl: cleanBase,
    bodyHtml,
  });

  const text = [
    `ANVAYA - Booking Cancelled (${booking.bookingReference})`,
    '',
    `Hello ${customerName},`,
    `Your reservation for ${booking.siteName} (${booking.visitDate}) has been cancelled.`,
    `Cancelled At: ${cancelledAt}`,
    `Reason: ${reason}`,
    `Refund Status: ${refundStatusLabel}${refundAmount > 0 ? ` (${formatInr(refundAmount)})` : ''}`,
    '',
    `Reservation Details: ${ticketUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * 7. Refund Processed Notification Email Template
 */
export function buildRefundProcessedEmail({
  booking,
  refund,
  customerName,
  customerEmail,
  baseUrl,
}) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const refundsUrl = `${cleanBase}/account/refunds`;
  const resolvedEmail = customerEmail || booking.visitorDetails?.primaryEmail || '';

  const refundId = refund?.refundId || booking.refund?.refundId || 'Processed';
  const gatewayRefundId =
    refund?.gateway?.cfRefundId ||
    refund?.gateway?.cashfreeRefundId ||
    booking.refund?.cashfreeRefundId ||
    'Verified';
  const originalTransactionId =
    booking.payment?.cfPaymentId ||
    booking.payment?.bankReference ||
    booking.payment?.cashfreeOrderId ||
    'Verified';
  const refundAmount = formatInr(
    refund?.approvedAmount ??
      refund?.requestedAmount ??
      booking.refund?.approvedAmount ??
      booking.cancellation?.refundAmount ??
      booking.totalAmount
  );
  const processedAt = formatDateTime(
    refund?.gateway?.processedAt || booking.refund?.processedAt || new Date()
  );
  const subject = `Refund Processed: ${refundAmount} for ${booking.bookingReference} | ANVAYA`;

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      Refund Settled
    </div>
    <h1 style="margin:0 0 10px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Refund Settlement Confirmed</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      Hello <strong>${escapeHtml(customerName)}</strong>, your refund for ANVAYA booking <strong>${escapeHtml(booking.bookingReference)}</strong> has been settled by the payment gateway.
    </p>

    <div style="background-color:#1E251E;color:#FFFFFF;border-radius:12px;padding:20px;text-align:center;margin-bottom:20px;border:1px solid #C9A227;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#D4B456;">Refund Amount Processed</div>
      <div style="font-size:30px;font-weight:700;font-family:Georgia,serif;color:#FFFFFF;margin-top:4px;">${escapeHtml(refundAmount)}</div>
      <div style="font-size:11px;color:#D8D0BE;margin-top:4px;">Status: REFUNDED</div>
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Refund Reference</td>
        <td style="padding:6px 0;font-size:12px;font-weight:700;font-family:monospace;color:#1B4332;">${escapeHtml(refundId)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Gateway Refund ID</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(gatewayRefundId)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Booking Reference</td>
        <td style="padding:6px 0;font-size:13px;font-weight:700;font-family:monospace;color:#1F2421;">${escapeHtml(booking.bookingReference)}</td>
      </tr>
      ${
        resolvedEmail
          ? `<tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Registered Email</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(resolvedEmail)}</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Original Transaction ID</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(originalTransactionId)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Heritage Destination</td>
        <td style="padding:6px 0;font-size:13px;font-weight:600;color:#1F2421;">${escapeHtml(booking.siteName)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Processed At</td>
        <td style="padding:6px 0;font-size:13px;color:#1F2421;">${escapeHtml(processedAt)}</td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:20px 0 8px 0;">
      <tr>
        <td align="center" style="border-radius:10px;border:1px solid #1B4332;background-color:#FFFFFF;">
          <a href="${escapeHtml(refundsUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:13px;font-weight:700;color:#1B4332;text-decoration:none;">
            View Refund History
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: `Official Refund Settlement • ${refundId}`,
    preheader: `Refund of ${refundAmount} processed for ${booking.bookingReference}.`,
    baseUrl: cleanBase,
    bodyHtml,
  });

  const text = [
    `ANVAYA - Refund Processed (${booking.bookingReference})`,
    '',
    `Hello ${customerName},`,
    `Refund Reference: ${refundId}`,
    `Gateway Refund ID: ${gatewayRefundId}`,
    `Original Transaction ID: ${originalTransactionId}`,
    `Refund Amount: ${refundAmount}`,
    `Booking Reference: ${booking.bookingReference}`,
    `Destination: ${booking.siteName}`,
    `Processed At: ${processedAt}`,
    '',
    `Refund History: ${refundsUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * 8. Admin Connectivity / Testing-Mode Verification Email Template
 */
export function buildAdminTestEmail({ recipient, sender, testingMode, baseUrl }) {
  const cleanBase = (baseUrl || 'https://heritage-site-crowd-management-syst.vercel.app').replace(/\/+$/, '');
  const subject = 'ANVAYA Resend Email Connectivity Verification';

  const bodyHtml = `
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:14px;">
      System Diagnostics
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-family:Georgia,serif;color:#1F2421;">Resend Integration Verified</h1>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#3E4440;">
      This diagnostic message confirms that ANVAYA's backend Resend transactional email service is properly initialized and able to deliver mail.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2D9C5;border-radius:12px;padding:16px;">
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;width:44%;">Sender Address</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(sender || 'onboarding@resend.dev')}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Verified Recipient</td>
        <td style="padding:6px 0;font-size:12px;font-family:monospace;color:#1F2421;">${escapeHtml(recipient)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Delivery Mode</td>
        <td style="padding:6px 0;font-size:12px;font-weight:700;color:#1B4332;">${testingMode ? 'TESTING SENDER (onboarding@resend.dev)' : 'PRODUCTION DOMAIN'}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:12px;color:#6E6A61;">Timestamp</td>
        <td style="padding:6px 0;font-size:12px;color:#1F2421;">${escapeHtml(formatDateTime(new Date()))}</td>
      </tr>
    </table>
  `;

  const html = renderEmailShell({
    title: subject,
    subtitle: 'Backend Resend Service Check',
    preheader: 'Resend transactional email connectivity verified.',
    baseUrl: cleanBase,
    bodyHtml,
  });

  const text = [
    'ANVAYA - Resend Email Connectivity Verification',
    `Sender: ${sender || 'onboarding@resend.dev'}`,
    `Recipient: ${recipient}`,
    `Mode: ${testingMode ? 'TESTING SENDER (onboarding@resend.dev)' : 'PRODUCTION DOMAIN'}`,
    `Timestamp: ${formatDateTime(new Date())}`,
  ].join('\n');

  return { subject, html, text };
}
