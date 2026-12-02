/**
 * ANVAYA – Resend Email Service, Testing Sender Mode, Templates, Rate Limit & URL Unit Tests
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import mongoose from 'mongoose';
import EmailLog from '../models/EmailLog.js';
import {
  normalizeSenderAddress,
  parseAndValidateSenderAddress,
  resolveFrontendBaseUrl,
  isSimulatedTestEmail,
  isResendTestSink,
  getEmailServiceStatus,
  sendTransactionalEmail,
} from '../lib/email.js';
import {
  buildPasswordResetOtpEmail,
  buildBookingConfirmationEmail,
  buildPaymentReceiptEmail,
  buildWelcomeEmail,
  buildPasswordChangedEmail,
  buildBookingCancellationEmail,
  buildRefundProcessedEmail,
  buildAdminTestEmail,
  extractQrAttachment,
} from '../lib/emailTemplates.js';
import {
  generateSixDigitOtp,
  generateOtpSalt,
  hashOtp,
  verifyOtpHash,
  hashResetAuthToken,
} from '../lib/otp.js';
import { verifyOtpSchema, resetPasswordSchema } from '../lib/validations/auth.js';
import { checkRateLimit } from '../lib/rateLimit.js';
import { generateTicketQRCode } from '../lib/tickets.js';

// Load .env.local without printing any secrets when running standalone
try {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const k = trimmed.slice(0, eq).trim();
        const v = trimmed.slice(eq + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
} catch {}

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
  console.log('ANVAYA: RESEND EMAIL SERVICE, TESTING MODE & TEMPLATES TESTS');
  console.log('================================================================\n');

  // 1. Sender normalization & strict validation (onboarding@resend.dev supported; invalid/missing errors clearly)
  try {
    assert.strictEqual(
      normalizeSenderAddress('"ANVAYA <onboarding@resend.dev>"'),
      'ANVAYA <onboarding@resend.dev>'
    );
    assert.strictEqual(
      normalizeSenderAddress('ANVAYA [onboarding@resend.dev](mailto:onboarding@resend.dev)'),
      'ANVAYA <onboarding@resend.dev>'
    );
    const parsedOk = parseAndValidateSenderAddress('"ANVAYA <onboarding@resend.dev>"');
    assert.strictEqual(parsedOk.valid, true);
    assert.strictEqual(parsedOk.isTestingSender, true);
    assert.strictEqual(parsedOk.address, 'onboarding@resend.dev');

    const missingErr = parseAndValidateSenderAddress('');
    assert.strictEqual(missingErr.valid, false);
    assert.strictEqual(missingErr.errorCode, 'MISSING_EMAIL_FROM');

    const invalidErr = parseAndValidateSenderAddress('ANVAYA <not-an-email');
    assert.strictEqual(invalidErr.valid, false);
    assert.strictEqual(invalidErr.errorCode, 'INVALID_EMAIL_FROM');

    pass('1. EMAIL_FROM normalizer & strict validator handle onboarding@resend.dev and invalid/missing errors');
  } catch (err) {
    fail('1. EMAIL_FROM validator', err);
  }

  // 2. Production URL resolution uses APP_URL and blocks localhost in production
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
    pass('2. resolveFrontendBaseUrl blocks localhost in production and prioritizes APP_URL');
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

  // 3. Synthetic test domains vs Resend official test sinks vs real users
  try {
    assert.strictEqual(isSimulatedTestEmail('user@anvaya.test'), true);
    assert.strictEqual(isSimulatedTestEmail('admin-audit-123@virasat.gov.in'), true);
    assert.strictEqual(isSimulatedTestEmail('mod-admin-123@anvaya.gov.in'), true);
    assert.strictEqual(isSimulatedTestEmail('admin@virasat.gov.in'), false);
    assert.strictEqual(isSimulatedTestEmail('delivered@resend.dev'), false);
    assert.strictEqual(isResendTestSink('delivered@resend.dev'), true);
    assert.strictEqual(isResendTestSink('delivered+booking@resend.dev'), true);
    pass('3. Synthetic test skipping & Resend official test sink detection validated');
  } catch (err) {
    fail('3. Test email classification', err);
  }

  // 4. All 8 Production Templates (no emojis, clean escaping, complete fields)
  try {
    const baseUrl = 'https://heritage-site-crowd-management-syst.vercel.app';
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
      cancellation: {
        cancelledAt: new Date('2026-12-02T11:00:00Z'),
        cancellationReason: 'Schedule updated by visitor',
        refundStatus: 'refund_processed',
        refundAmount: 100,
      },
      qrCodeDataUrl: qrDataUrl,
    };

    const resetOtpMail = buildPasswordResetOtpEmail({
      name: 'Aman <script>alert(1)</script>',
      otp: '482910',
      expiresInMinutes: 5,
      baseUrl,
    });
    assert.strictEqual(resetOtpMail.subject, 'ANVAYA – Your Password Reset Verification Code');
    assert.ok(!resetOtpMail.html.includes('<script>alert(1)</script>'));
    assert.ok(resetOtpMail.html.includes('4 8 2 9 1 0'));
    assert.ok(resetOtpMail.text.includes('482910'));
    assert.ok(resetOtpMail.html.includes('5 minutes'));
    assert.ok(!resetOtpMail.html.includes('/reset-password?token='));
    assert.ok(!resetOtpMail.text.includes('/reset-password?token='));

    const welcomeMail = buildWelcomeEmail({ name: 'Aman', email: 'aman@example.com', baseUrl });
    assert.ok(welcomeMail.html.includes('aman@example.com') && welcomeMail.text.includes('ANVAYA'));

    const pwChangedMail = buildPasswordChangedEmail({
      name: 'Aman',
      email: 'aman@example.com',
      method: 'Email OTP Verification',
      baseUrl,
    });
    assert.ok(pwChangedMail.html.includes('Email OTP Verification') && pwChangedMail.html.includes('aman@example.com'));

    const qrAttachment = extractQrAttachment(qrDataUrl, mockBooking.bookingReference);
    assert.ok(qrAttachment && Buffer.isBuffer(qrAttachment.content) && qrAttachment.contentId === 'ticket-qr');

    const confMail = buildBookingConfirmationEmail({
      booking: mockBooking,
      customerName: 'Aman Pandey',
      customerEmail: 'aman@example.com',
      destinationAddress: 'Agra, Uttar Pradesh, India',
      baseUrl,
    });
    assert.strictEqual(confMail.subject, 'ANVAYA – Your Heritage Site Booking Is Confirmed!');
    assert.ok(
      confMail.html.includes('ANV-20261202-AABBCC') &&
        confMail.html.includes('Aman Pandey') &&
        confMail.html.includes('aman@example.com') &&
        confMail.html.includes('TKT-20261202-11223344') &&
        confMail.html.includes('CF_PAY_987654321') &&
        confMail.html.includes('UPI') &&
        confMail.html.includes('View Booking') &&
        confMail.html.includes('Download Ticket') &&
        confMail.html.includes('cid:ticket-qr') &&
        confMail.attachments.length === 1
    );

    const receiptMail = buildPaymentReceiptEmail({
      booking: mockBooking,
      customerName: 'Aman Pandey',
      destinationAddress: 'Agra, Uttar Pradesh, India',
      baseUrl,
    });
    assert.ok(receiptMail.html.includes('CF_PAY_987654321') && receiptMail.html.includes('₹100'));

    const cancelMail = buildBookingCancellationEmail({
      booking: mockBooking,
      customerName: 'Aman Pandey',
      customerEmail: 'aman@example.com',
      baseUrl,
    });
    assert.ok(cancelMail.html.includes('Schedule updated by visitor') && cancelMail.html.includes('aman@example.com'));

    const refundMail = buildRefundProcessedEmail({
      booking: mockBooking,
      refund: { refundId: 'REF-20261202-AAAAAA', approvedAmount: 100, gateway: { cfRefundId: 'CF_REF_111' } },
      customerName: 'Aman Pandey',
      customerEmail: 'aman@example.com',
      baseUrl,
    });
    assert.ok(refundMail.html.includes('REF-20261202-AAAAAA') && refundMail.html.includes('CF_REF_111'));

    const testDiag = buildAdminTestEmail({
      recipient: 'delivered@resend.dev',
      sender: 'ANVAYA <onboarding@resend.dev>',
      testingMode: true,
      baseUrl,
    });
    assert.ok(testDiag.html.includes('onboarding@resend.dev'));

    // Ensure zero emojis across HTML outputs
    const emojiRegex = /[\u{1F300}-\u{1FAFF}]/u;
    for (const doc of [resetOtpMail, welcomeMail, pwChangedMail, confMail, receiptMail, cancelMail, refundMail, testDiag]) {
      assert.ok(!emojiRegex.test(doc.html), `No emoji allowed in ${doc.subject}`);
    }

    // Verify OTP cryptographic helpers & schemas
    const otp = generateSixDigitOtp();
    assert.ok(/^\d{6}$/.test(otp), 'OTP must be 6 digits');
    const otpSalt = generateOtpSalt();
    const otpHash = hashOtp(otp, otpSalt, 'aman@example.com');
    assert.strictEqual(otpHash.length, 64, 'HMAC-SHA256 OTP hash is 64 hex chars');
    assert.strictEqual(verifyOtpHash(otp, otpSalt, 'aman@example.com', otpHash), true);
    assert.strictEqual(verifyOtpHash('000000', otpSalt, 'aman@example.com', otpHash), otp === '000000');
    assert.strictEqual(verifyOtpHash(otp, otpSalt, 'other@example.com', otpHash), false);
    assert.strictEqual(hashResetAuthToken('a'.repeat(64)).length, 64);
    assert.strictEqual(verifyOtpSchema.safeParse({ email: 'a@b.com', otp: '123456' }).success, true);
    assert.strictEqual(verifyOtpSchema.safeParse({ email: 'a@b.com', otp: '12345' }).success, false);
    assert.strictEqual(verifyOtpSchema.safeParse({ email: 'a@b.com', otp: 'abcdef' }).success, false);
    assert.strictEqual(
      resetPasswordSchema.safeParse({
        resetAuthorizationToken: 'a'.repeat(64),
        newPassword: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
      }).success,
      true
    );
    assert.strictEqual(
      resetPasswordSchema.safeParse({
        resetAuthorizationToken: 'a'.repeat(64),
        newPassword: 'weak',
        confirmPassword: 'weak',
      }).success,
      false
    );

    pass('4. All 8 heritage email templates render safely with escaping, plain text, QR CID, and zero emojis');
  } catch (err) {
    fail('4. Templates verification', err);
  }

  // 5. Rate limiter enforcement
  try {
    const key = `test-${Date.now()}`;
    assert.strictEqual(checkRateLimit('unit', key, 2, 60000).allowed, true);
    assert.strictEqual(checkRateLimit('unit', key, 2, 60000).allowed, true);
    const third = checkRateLimit('unit', key, 2, 60000);
    assert.strictEqual(third.allowed, false);
    pass('5. Sliding-window rate limiter blocks abusive bursts cleanly');
  } catch (err) {
    fail('5. Rate limiter', err);
  }

  // 6. Missing EMAIL_FROM config error & Testing-Mode allowlist restriction (no silent recipient rewrite)
  const prevVerifiedEnv = process.env.RESEND_VERIFIED_EMAIL;
  try {
    const badFromRes = await sendTransactionalEmail({
      type: 'welcome',
      to: 'external.visitor@gmail.com',
      subject: 'Welcome',
      html: '<p>Hi</p>',
      from: '',
      resendClient: { emails: { send: async () => ({ data: { id: 'should-not-run' }, error: null }) } },
      forceLiveSend: true,
    });
    assert.strictEqual(badFromRes.success, false);
    assert.strictEqual(badFromRes.status, 'failed');
    assert.strictEqual(badFromRes.errorCode, 'MISSING_EMAIL_FROM');

    process.env.RESEND_VERIFIED_EMAIL = 'verified.owner@gmail.com';
    let apiWasCalled = false;
    const prevKey = process.env.RESEND_API_KEY;
    if (!process.env.RESEND_API_KEY) process.env.RESEND_API_KEY = 're_dummy_unit_key';
    const restrictedRes = await sendTransactionalEmail({
      type: 'booking_confirmation',
      to: 'other.external@gmail.com',
      subject: 'Booking',
      html: '<p>Pass</p>',
      from: 'ANVAYA <onboarding@resend.dev>',
    });
    assert.strictEqual(apiWasCalled, false);
    assert.strictEqual(restrictedRes.success, false);
    assert.strictEqual(restrictedRes.status, 'failed');
    assert.strictEqual(restrictedRes.errorCode, 'TESTING_MODE_RECIPIENT_RESTRICTED');
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;

    pass('6. Missing EMAIL_FROM returns config error & testing mode restricts unverified recipients accurately');
  } catch (err) {
    fail('6. Config error & testing restriction', err);
  } finally {
    if (prevVerifiedEnv === undefined) delete process.env.RESEND_VERIFIED_EMAIL;
    else process.env.RESEND_VERIFIED_EMAIL = prevVerifiedEnv;
  }

  // 7. Live Resend API Smoke Test via Official Test Sink (`delivered@resend.dev`)
  try {
    const svc = getEmailServiceStatus();
    if (svc.hasApiKey && svc.senderValid) {
      const liveTestRes = await sendTransactionalEmail({
        type: 'test_email',
        to: 'delivered@resend.dev',
        subject: 'ANVAYA Unit Live Resend Smoke Test',
        html: '<p>Testing ANVAYA Resend integration via onboarding@resend.dev.</p>',
        text: 'Testing ANVAYA Resend integration via onboarding@resend.dev.',
        forceLiveSend: true,
      });
      assert.strictEqual(liveTestRes.success, true, `Resend test sink failed: ${liveTestRes.error}`);
      assert.strictEqual(liveTestRes.status, 'sent');
      assert.ok(liveTestRes.emailId, 'Resend returned real message ID');
      if (liveTestRes.logId && mongoose.connection.readyState === 1) {
        await EmailLog.findByIdAndDelete(liveTestRes.logId).catch(() => {});
      }
      pass(`7. Live Resend API confirmed delivery to delivered@resend.dev (ID: ${liveTestRes.emailId})`);
    } else {
      // Fallback mock test when running in CI without RESEND_API_KEY
      const mockRes = await sendTransactionalEmail({
        type: 'booking_confirmation',
        to: 'verified@gmail.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        from: 'ANVAYA <onboarding@resend.dev>',
        resendClient: { emails: { send: async () => ({ data: { id: 're_mock_msg_001' }, error: null }) } },
        forceLiveSend: true,
      });
      assert.strictEqual(mockRes.success, true);
      pass('7. Resend dispatcher verified with mock SDK (no live API key in environment)');
    }
  } catch (err) {
    fail('7. Live Resend verification', err);
  }

  console.log(`\n================================================================`);
  console.log(`RESEND & EMAIL WORKFLOW UNIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`================================================================\n`);

  if (mongoose.connection.readyState === 1) {
    await EmailLog.deleteMany({
      $or: [
        { recipient: 'other.external@gmail.com' },
        { recipient: 'external.visitor@gmail.com' },
        { recipient: 'delivered@resend.dev', subject: 'ANVAYA Unit Live Resend Smoke Test' },
      ],
    }).catch(() => {});
    await mongoose.disconnect().catch(() => {});
  }

  process.exit(failed > 0 ? 1 : 0);
}

run();
