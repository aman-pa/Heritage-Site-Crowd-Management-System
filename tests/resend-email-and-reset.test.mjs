/**
 * ANVAYA – Resend Email Service, Templates, Rate Limit & Production URL Unit Tests
 * Tests without mutating production users or relying on external DNS verification.
 */

import assert from 'assert';
import {
  normalizeSenderAddress,
  resolveFrontendBaseUrl,
  isSimulatedTestEmail,
  sendTransactionalEmail,
} from '../lib/email.js';
import {
  buildPasswordResetEmail,
  buildBookingConfirmationEmail,
  buildPaymentReceiptEmail,
  extractQrAttachment,
} from '../lib/emailTemplates.js';
import { checkRateLimit } from '../lib/rateLimit.js';
import { generateTicketQRCode } from '../lib/tickets.js';

let passed = 0;
let failed = 0;

function pass(name) {
  passed++;
  console.log(`[PASS] ${name}`);
}

function fail(name, err) {
  failed++;
  console.error(`[FAIL] ${name}:`, err?.message || err);
}

async function run() {
  console.log('\n================================================================');
  console.log('ANVAYA: RESEND EMAIL SERVICE, TEMPLATES & SECURITY UNIT TESTS');
  console.log('================================================================\n');

  // 1. Sender normalization (handles Markdown mailto & quotes)
  try {
    assert.strictEqual(
      normalizeSenderAddress('"ANVAYA <noreply@heritage-site-crowd-management-syst.vercel.app>"'),
      'ANVAYA <noreply@heritage-site-crowd-management-syst.vercel.app>'
    );
    assert.strictEqual(
      normalizeSenderAddress('ANVAYA [noreply@heritage-site-crowd-management-syst.vercel.app](mailto:noreply@heritage-site-crowd-management-syst.vercel.app)'),
      'ANVAYA <noreply@heritage-site-crowd-management-syst.vercel.app>'
    );
    pass('1. EMAIL_FROM normalizer converts Markdown mailto and strips quotes cleanly');
  } catch (err) {
    fail('1. EMAIL_FROM normalizer', err);
  }

  // 2. Production URL resolution never leaks localhost when NODE_ENV=production
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAppUrl = process.env.APP_URL;
  const prevNextPublicUrl = process.env.NEXT_PUBLIC_APP_URL;
  const prevAllowLocal = process.env.ALLOW_LOCALHOST_EMAIL_URLS;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.APP_URL;
    delete process.env.FRONTEND_URL;
    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
    delete process.env.ALLOW_LOCALHOST_EMAIL_URLS;
    const resolvedFallback = resolveFrontendBaseUrl(null);
    assert.ok(!resolvedFallback.includes('localhost'), 'Production URL must never fall back to localhost');
    assert.strictEqual(resolvedFallback, 'https://heritage-site-crowd-management-syst.vercel.app');

    process.env.APP_URL = 'https://heritage-site-crowd-management-syst.vercel.app/';
    assert.strictEqual(
      resolveFrontendBaseUrl(null),
      'https://heritage-site-crowd-management-syst.vercel.app'
    );
    pass('2. resolveFrontendBaseUrl blocks localhost in production and uses APP_URL');
  } catch (err) {
    fail('2. resolveFrontendBaseUrl production guard', err);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevNextPublicUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = prevNextPublicUrl;
    if (prevAllowLocal === undefined) delete process.env.ALLOW_LOCALHOST_EMAIL_URLS;
    else process.env.ALLOW_LOCALHOST_EMAIL_URLS = prevAllowLocal;
  }

  // 3. Test domain detection
  try {
    assert.strictEqual(isSimulatedTestEmail('user@anvaya.test'), true);
    assert.strictEqual(isSimulatedTestEmail('admin-audit-123@virasat.gov.in'), true);
    assert.strictEqual(isSimulatedTestEmail('admin@virasat.gov.in'), false);
    assert.strictEqual(isSimulatedTestEmail('amanpandey10a3@gmail.com'), false);
    pass('3. isSimulatedTestEmail skips synthetic test addresses without skipping real users');
  } catch (err) {
    fail('3. isSimulatedTestEmail', err);
  }

  // 4. Password Reset template content + XSS HTML escaping
  try {
    const resetMail = buildPasswordResetEmail({
      name: 'Aman <script>alert(1)</script>',
      resetUrl: 'https://heritage-site-crowd-management-syst.vercel.app/reset-password?token=abc123',
      expiresInMinutes: 20,
      baseUrl: 'https://heritage-site-crowd-management-syst.vercel.app',
    });
    assert.strictEqual(resetMail.subject, 'Reset Your ANVAYA Account Password');
    assert.ok(!resetMail.html.includes('<script>alert(1)</script>'), 'Escapes malicious user name HTML');
    assert.ok(resetMail.html.includes('https://heritage-site-crowd-management-syst.vercel.app/reset-password?token=abc123'));
    assert.ok(resetMail.html.includes('20 minutes'));
    assert.ok(resetMail.html.includes('anvaya-logo.png'));
    assert.ok(resetMail.html.includes('Security Notice'));
    pass('4. Password reset email template renders escaped HTML, button URL, expiry, logo & warning');
  } catch (err) {
    fail('4. Password reset template', err);
  }

  // 5. Booking Confirmation & Payment Receipt templates + actual QR CID extraction
  try {
    const qrDataUrl = await generateTicketQRCode({
      bookingReference: 'ANV-20261202-AABBCC',
      ticketCode: 'TKT-20261202-11223344',
      siteSlug: 'taj-mahal',
      visitDate: '2026-12-20',
      timeSlot: { startTime: '06:00', endTime: '09:00' },
      totalTickets: 2,
    });

    const mockBooking = {
      bookingReference: 'ANV-20261202-AABBCC',
      ticketCode: 'TKT-20261202-11223344',
      heritageSite: 'taj-mahal',
      siteName: 'Taj Mahal',
      siteLocation: 'Agra, Uttar Pradesh',
      visitDate: '2026-12-20',
      timeSlot: { startTime: '06:00', endTime: '09:00', slotLabel: 'Morning Window 1' },
      tickets: [
        { category: 'indianAdult', categoryName: 'Indian Citizen', quantity: 2, unitPrice: 50, subtotal: 100 },
      ],
      totalTickets: 2,
      totalAmount: 100,
      currency: 'INR',
      paymentStatus: 'completed',
      paymentMethod: 'cashfree',
      payment: {
        cashfreeOrderId: 'ANVAYA-ANV-20261202-AABBCC',
        cfPaymentId: 'CF_PAY_987654321',
        paymentMethod: 'upi',
        paymentAmount: 100,
        paymentTime: new Date('2026-12-02T10:00:00Z'),
        paidAt: new Date('2026-12-02T10:00:00Z'),
      },
      qrCodeDataUrl: qrDataUrl,
    };

    const qrAttachment = extractQrAttachment(qrDataUrl, mockBooking.bookingReference);
    assert.ok(qrAttachment && Buffer.isBuffer(qrAttachment.content), 'QR Buffer extracted');
    assert.strictEqual(qrAttachment.contentId, 'ticket-qr');
    assert.strictEqual(qrAttachment.contentType, 'image/png');

    const confMail = buildBookingConfirmationEmail({
      booking: mockBooking,
      customerName: 'Aman Pandey',
      destinationAddress: 'Agra, Uttar Pradesh, India',
      baseUrl: 'https://heritage-site-crowd-management-syst.vercel.app',
    });
    assert.ok(confMail.html.includes('ANV-20261202-AABBCC'));
    assert.ok(confMail.html.includes('TKT-20261202-11223344'));
    assert.ok(confMail.html.includes('Taj Mahal'));
    assert.ok(confMail.html.includes('Agra, Uttar Pradesh, India'));
    assert.ok(confMail.html.includes('cid:ticket-qr'));
    assert.ok(confMail.html.includes('/tickets/ANV-20261202-AABBCC'));
    assert.strictEqual(confMail.attachments.length, 1);

    const receiptMail = buildPaymentReceiptEmail({
      booking: mockBooking,
      customerName: 'Aman Pandey',
      destinationAddress: 'Agra, Uttar Pradesh, India',
      baseUrl: 'https://heritage-site-crowd-management-syst.vercel.app',
    });
    assert.ok(receiptMail.html.includes('CF_PAY_987654321'));
    assert.ok(receiptMail.html.includes('UPI'));
    assert.ok(receiptMail.html.includes('₹100'));
    assert.ok(receiptMail.html.includes('COMPLETED'));
    pass('5. Booking Confirmation (with QR CID attachment) & Payment Receipt templates validated');
  } catch (err) {
    fail('5. Booking & Receipt templates', err);
  }

  // 6. Rate limiter enforcement
  try {
    const key = `test-${Date.now()}`;
    assert.strictEqual(checkRateLimit('unit', key, 2, 60000).allowed, true);
    assert.strictEqual(checkRateLimit('unit', key, 2, 60000).allowed, true);
    const third = checkRateLimit('unit', key, 2, 60000);
    assert.strictEqual(third.allowed, false);
    assert.ok(third.retryAfterSeconds >= 1);
    pass('6. Sliding-window rate limiter blocks abusive bursts cleanly');
  } catch (err) {
    fail('6. Rate limiter', err);
  }

  // 7. Resend dispatcher with injected mock SDK (success & domain-error handling)
  try {
    let capturedPayload = null;
    const mockSuccessClient = {
      emails: {
        async send(payload) {
          capturedPayload = payload;
          return { data: { id: 're_mock_msg_001' }, error: null };
        },
      },
    };
    const resOk = await sendTransactionalEmail({
      type: 'booking_confirmation',
      to: 'real.visitor@gmail.com',
      subject: 'Test Subject',
      html: '<p>Hello</p>',
      from: '"ANVAYA <noreply@heritage-site-crowd-management-syst.vercel.app>"',
      resendClient: mockSuccessClient,
      forceLiveSend: true,
    });
    assert.strictEqual(resOk.success, true);
    assert.strictEqual(resOk.status, 'sent');
    assert.strictEqual(resOk.emailId, 're_mock_msg_001');
    assert.strictEqual(capturedPayload.from, 'ANVAYA <noreply@heritage-site-crowd-management-syst.vercel.app>');

    const mockErrorClient = {
      emails: {
        async send() {
          return {
            data: null,
            error: { name: 'validation_error', message: 'The vercel.app domain is not verified.' },
          };
        },
      },
    };
    const resErr = await sendTransactionalEmail({
      type: 'password_reset',
      to: 'real.visitor@gmail.com',
      subject: 'Reset Your ANVAYA Account Password',
      html: '<p>Reset</p>',
      resendClient: mockErrorClient,
      forceLiveSend: true,
    });
    assert.strictEqual(resErr.success, false);
    assert.strictEqual(resErr.status, 'failed');
    assert.strictEqual(resErr.errorCode, 'validation_error');
    pass('7. Resend dispatcher handles success delivery & unverified-domain errors cleanly without throwing');
  } catch (err) {
    fail('7. Resend dispatcher', err);
  }

  console.log(`\n================================================================`);
  console.log(`RESEND & EMAIL WORKFLOW UNIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`================================================================\n`);
  if (failed > 0) process.exit(1);
}

run();
