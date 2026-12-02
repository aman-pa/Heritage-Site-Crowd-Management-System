/**
 * ANVAYA – Comprehensive Email OTP Recovery & Booking Confirmation Email Audit Suite
 *
 * Tests all 21 scenarios required in Part 8 against the live Next.js server,
 * MongoDB database, Cashfree webhook/verification pipeline, and Resend email service.
 */

import assert from 'assert';
import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  generateOtpSalt,
  hashOtp,
  issuePasswordResetOtp,
} from '../lib/otp.js';
import { sendPostPaymentBookingEmails, retryBookingNotification } from '../lib/bookingEmails.js';
import { buildBookingConfirmationEmail, extractQrAttachment } from '../lib/emailTemplates.js';
import { sendTransactionalEmail } from '../lib/email.js';
import { generateTicketQRCode } from '../lib/tickets.js';

try {
  process.loadEnvFile('.env.local');
} catch {}

const BASE_URL = process.env.TEST_APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://127.0.0.1:3015';
const MONGO_URI = process.env.MONGODB_URI;

export async function runOtpAndBookingEmailAudit() {
  console.log('\n================================================================');
  console.log('ANVAYA: EMAIL OTP RECOVERY & BOOKING CONFIRMATION EMAIL AUDIT');
  console.log('================================================================\n');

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

  if (!MONGO_URI) {
    throw new Error('MONGODB_URI is required to run OTP & booking email audit');
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(MONGO_URI);
  }
  const db = mongoose.connection.db;
  const usersCol = db.collection('users');
  const slotsCol = db.collection('timeslots');
  const bookingsCol = db.collection('bookings');
  const emailLogsCol = db.collection('emaillogs');
  const otpCol = db.collection('otpverifications');

  const ts = Date.now();
  const visitorEmail = `otp-visitor-${ts}@anvaya.test`;
  const adminEmail = `otp-admin-${ts}@anvaya.gov.in`;
  const restrictedExternalEmail = `unverified-otp-${ts}@gmail.com`;
  const sinkEmail = `delivered+otp-${ts}@resend.dev`;

  let visitorId = null;
  let visitorCookie = '';
  let adminCookie = '';
  let sinkUserId = null;
  let restrictedUserId = null;
  let createdSlotId = null;
  const createdBookingIds = [];

  async function registerUser(name, email, role = 'visitor') {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        password: 'Password123!',
        phone: '+919876543210',
        nationality: 'Indian',
      }),
    });
    assert.strictEqual(res.status, 201, `Register ${email}`);
    const json = await res.json();
    const userId = json.data.user.id;
    let cookie = res.headers.get('set-cookie')?.split(';')[0] || '';
    if (role !== 'visitor') {
      await usersCol.updateOne(
        { _id: new mongoose.Types.ObjectId(userId) },
        { $set: { role, isActive: true } }
      );
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password123!' }),
      });
      cookie = loginRes.headers.get('set-cookie')?.split(';')[0] || '';
    }
    return { userId, cookie };
  }

  try {
    const visitor = await registerUser('OTP Test Visitor', visitorEmail, 'visitor');
    visitorId = visitor.userId;
    visitorCookie = visitor.cookie;

    const admin = await registerUser('OTP Test Admin', adminEmail, 'admin');
    adminCookie = admin.cookie;

    const sinkUser = await registerUser('Resend Sink Visitor', sinkEmail, 'visitor');
    sinkUserId = sinkUser.userId;

    // Create restricted external user directly in DB to test testing-mode restrictions cleanly
    const restrictedInsert = await usersCol.insertOne({
      name: 'External Restricted User',
      email: restrictedExternalEmail,
      password: '$2a$12$dummyHashValueForTestingOnly0000000000000000000000000',
      role: 'visitor',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    restrictedUserId = restrictedInsert.insertedId.toString();

    // 1. Valid registered email requests OTP
    let firstOtpId = null;
    try {
      const res = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      const json = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(json.success, true);
      assert.strictEqual(json.data.expiresInSeconds, 300);

      const rec = await otpCol.findOne(
        { email: visitorEmail, purpose: 'PASSWORD_RESET', status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      assert.ok(rec, 'OtpVerification record saved');
      assert.strictEqual(rec.otpHash.length, 64, 'Only cryptographic hash stored');
      assert.strictEqual(rec.otp, undefined, 'Plaintext OTP never stored');
      assert.strictEqual(rec.purpose, 'PASSWORD_RESET');
      firstOtpId = rec._id;
      pass('Case 1: Valid registered email requests OTP (hashed, 5-min expiry, PASSWORD_RESET)');
    } catch (err) {
      fail('Case 1: Valid registered email requests OTP', err);
    }

    // 2. Invalid email format
    try {
      const res = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'invalid-email-format' }),
      });
      assert.strictEqual(res.status, 400);
      pass('Case 2: Invalid email format rejected with HTTP 400');
    } catch (err) {
      fail('Case 2: Invalid email format', err);
    }

    // 3. OTP email successfully delivered (via Resend official test sink or mocked SDK)
    try {
      const hasLiveResend =
        process.env.RESEND_API_KEY &&
        process.env.RESEND_API_KEY !== 'YOUR_NEW_RESEND_API_KEY';

      if (hasLiveResend) {
        await new Promise((r) => setTimeout(r, 650));
        const sinkRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: sinkEmail }),
        });
        const sinkJson = await sinkRes.json();
        assert.strictEqual(sinkRes.status, 200, `Live sink OTP failed: ${sinkJson.message}`);
        const sinkLog = await emailLogsCol.findOne(
          { recipient: sinkEmail, type: 'password_reset_otp' },
          { sort: { createdAt: -1 } }
        );
        assert.strictEqual(sinkLog?.status, 'sent', 'Resend confirmed delivery of OTP email');
        assert.ok(sinkLog?.resendId, 'Resend returned real message ID for OTP email');
        pass(`Case 3: OTP email successfully delivered via Resend (ID: ${sinkLog.resendId})`);
      } else {
        const mockRes = await issuePasswordResetOtp({
          email: sinkEmail,
          resendClient: {
            emails: { send: async () => ({ data: { id: 're_mock_otp_001' }, error: null }) },
          },
          forceLiveSend: true,
        });
        assert.strictEqual(mockRes.ok, true);
        pass('Case 3: OTP email delivery verified via mock Resend SDK');
      }
    } catch (err) {
      fail('Case 3: OTP email successfully delivered', err);
    }

    // 4. Incorrect OTP
    try {
      const salt = generateOtpSalt();
      const correctOtp = '739104';
      await otpCol.updateOne(
        { _id: firstOtpId },
        {
          $set: {
            otpHash: hashOtp(correctOtp, salt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: salt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );
      const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: '000111' }),
      });
      assert.strictEqual(res.status, 400);
      const updated = await otpCol.findOne({ _id: firstOtpId });
      assert.strictEqual(updated.attemptCount, 1);
      pass('Case 4: Incorrect OTP rejected and attemptCount incremented');
    } catch (err) {
      fail('Case 4: Incorrect OTP', err);
    }

    // 5. Expired OTP
    try {
      const salt = generateOtpSalt();
      await otpCol.updateOne(
        { _id: firstOtpId },
        {
          $set: {
            otpHash: hashOtp('123456', salt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: salt,
            expiresAt: new Date(Date.now() - 10 * 1000),
          },
        }
      );
      const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: '123456' }),
      });
      assert.strictEqual(res.status, 400);
      pass('Case 5: Expired OTP rejected');
    } catch (err) {
      fail('Case 5: Expired OTP', err);
    }

    // 6. OTP reused after successful verification
    let resetAuthTokenForReuseCheck = null;
    try {
      // Request fresh OTP
      const reqRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(reqRes.status, 200);
      const activeDoc = await otpCol.findOne(
        { email: visitorEmail, status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      const salt = generateOtpSalt();
      const singleUseOtp = '518293';
      await otpCol.updateOne(
        { _id: activeDoc._id },
        {
          $set: {
            otpHash: hashOtp(singleUseOtp, salt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: salt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );

      const firstVerify = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: singleUseOtp }),
      });
      assert.strictEqual(firstVerify.status, 200);
      const verifyJson = await firstVerify.json();
      resetAuthTokenForReuseCheck = verifyJson.data?.resetAuthorizationToken;
      assert.ok(resetAuthTokenForReuseCheck);

      const secondVerify = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: singleUseOtp }),
      });
      assert.strictEqual(secondVerify.status, 400);
      pass('Case 6: OTP cannot be reused after successful verification (single-use enforced)');
    } catch (err) {
      fail('Case 6: OTP reused after successful verification', err);
    }

    // 7. More than five incorrect attempts
    try {
      const reqRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(reqRes.status, 200);
      const activeDoc = await otpCol.findOne(
        { email: visitorEmail, status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      const salt = generateOtpSalt();
      const lockedOtp = '829104';
      await otpCol.updateOne(
        { _id: activeDoc._id },
        {
          $set: {
            otpHash: hashOtp(lockedOtp, salt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: salt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );
      for (let i = 1; i <= 5; i++) {
        const badRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: visitorEmail, otp: '999999' }),
        });
        assert.strictEqual(badRes.status, 400);
      }
      // Even correct OTP must now fail on 6th attempt
      const sixthRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: lockedOtp }),
      });
      assert.strictEqual(sixthRes.status, 400);
      const lockedDoc = await otpCol.findOne({ _id: activeDoc._id });
      assert.strictEqual(lockedDoc.status, 'locked');
      pass('Case 7: >5 incorrect attempts locks OTP and blocks valid code thereafter');
    } catch (err) {
      fail('Case 7: More than five incorrect attempts', err);
    }

    // 8 & 9. Resend OTP + Old OTP invalidated after resend
    let activeResentId = null;
    try {
      const firstReq = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(firstReq.status, 200);
      const oldDoc = await otpCol.findOne(
        { email: visitorEmail, status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      const oldSalt = generateOtpSalt();
      const oldCode = '111222';
      await otpCol.updateOne(
        { _id: oldDoc._id },
        { $set: { otpHash: hashOtp(oldCode, oldSalt, visitorEmail, 'PASSWORD_RESET'), otpSalt: oldSalt } }
      );

      // Resend OTP
      const resendReq = await fetch(`${BASE_URL}/api/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(resendReq.status, 200);
      const refreshedOldDoc = await otpCol.findOne({ _id: oldDoc._id });
      assert.strictEqual(refreshedOldDoc.status, 'invalidated');

      // Trying to verify old OTP must fail
      const oldVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: oldCode }),
      });
      assert.strictEqual(oldVerifyRes.status, 400);

      const newestDoc = await otpCol.findOne(
        { email: visitorEmail, status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      assert.ok(newestDoc && newestDoc._id.toString() !== oldDoc._id.toString());
      activeResentId = newestDoc._id;
      pass('Cases 8 & 9: Resend OTP issues new code and invalidates old OTP');
    } catch (err) {
      fail('Cases 8 & 9: Resend OTP & Old OTP invalidation', err);
    }

    // 10, 11, 12. Password confirmation mismatch, reset without OTP verification, password successfully changed
    try {
      // Case 12: Reset without OTP verification
      const noOtpReset = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken: 'e'.repeat(64),
          newPassword: 'StrongNewPassword2026!',
          confirmPassword: 'StrongNewPassword2026!',
        }),
      });
      assert.strictEqual(noOtpReset.status, 400);

      // Verify latest OTP to obtain real resetAuthorizationToken
      const salt = generateOtpSalt();
      const validCode = '492817';
      await otpCol.updateOne(
        { _id: activeResentId },
        {
          $set: {
            otpHash: hashOtp(validCode, salt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: salt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );
      const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: validCode }),
      });
      const verifyJson = await verifyRes.json();
      assert.strictEqual(verifyRes.status, 200);
      const authToken = verifyJson.data.resetAuthorizationToken;

      // Case 11: Password confirmation mismatch
      const mismatchRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken: authToken,
          newPassword: 'StrongNewPassword2026!',
          confirmPassword: 'DifferentPassword2026!',
        }),
      });
      assert.strictEqual(mismatchRes.status, 400);

      // Case 10: Password successfully changed
      const changeRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken: authToken,
          newPassword: 'StrongNewPassword2026!',
          confirmPassword: 'StrongNewPassword2026!',
        }),
      });
      assert.strictEqual(changeRes.status, 200);

      // Auth token replay rejected
      const replayRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken: authToken,
          newPassword: 'AnotherStrongPassword2026!',
          confirmPassword: 'AnotherStrongPassword2026!',
        }),
      });
      assert.strictEqual(replayRes.status, 400);

      // Login with new password works; old password rejected
      const badLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, password: 'Password123!' }),
      });
      assert.strictEqual(badLogin.status, 401);

      const goodLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, password: 'StrongNewPassword2026!' }),
      });
      assert.strictEqual(goodLogin.status, 200);

      // PASSWORD_CHANGED notification logged
      const pwChangedLog = await emailLogsCol.findOne(
        { recipient: visitorEmail, type: 'password_changed' },
        { sort: { createdAt: -1 } }
      );
      assert.ok(pwChangedLog, 'PASSWORD_CHANGED email logged after update');
      pass('Cases 10, 11 & 12: Auth-token enforcement, mismatch rejection, password change & email notification verified');
    } catch (err) {
      fail('Cases 10, 11 & 12: Password update security', err);
    }

    // 13. Resend testing-mode recipient restriction (never allows proceeding with undelivered OTP)
    try {
      const restrictedRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: restrictedExternalEmail }),
      });
      const restrictedJson = await restrictedRes.json();
      assert.strictEqual(restrictedRes.status, 422, `Expected 422 testing restriction, got ${restrictedRes.status}: ${restrictedJson.message}`);
      assert.strictEqual(restrictedJson.success, false);
      assert.strictEqual(restrictedJson.code, 'TESTING_MODE_RECIPIENT_RESTRICTED');

      const pendingRestrictedOtp = await otpCol.findOne({
        email: restrictedExternalEmail,
        status: 'pending',
      });
      assert.strictEqual(pendingRestrictedOtp, null, 'No active pending OTP exists when Resend rejects delivery');

      // Also verify mock Resend testing restriction directly
      const prevVerified = process.env.RESEND_VERIFIED_EMAIL;
      process.env.RESEND_VERIFIED_EMAIL = 'verified.owner@gmail.com';
      const preBlocked = await sendTransactionalEmail({
        type: 'password_reset_otp',
        to: 'another.user@gmail.com',
        subject: 'ANVAYA – Your Password Reset Verification Code',
        html: '<p>OTP</p>',
        from: 'ANVAYA <onboarding@resend.dev>',
      });
      assert.strictEqual(preBlocked.success, false);
      assert.strictEqual(preBlocked.errorCode, 'TESTING_MODE_RECIPIENT_RESTRICTED');
      if (prevVerified === undefined) delete process.env.RESEND_VERIFIED_EMAIL;
      else process.env.RESEND_VERIFIED_EMAIL = prevVerified;

      pass('Case 13: Resend testing-mode recipient restriction blocks undelivered OTP cleanly');
    } catch (err) {
      fail('Case 13: Resend testing-mode recipient restriction', err);
    }

    // Prepare slot for Booking & Payment Email cases (14 - 20)
    const futureDate = new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10);
    const slotIns = await slotsCol.insertOne({
      heritageSite: 'taj-mahal',
      date: futureDate,
      startTime: '06:00',
      endTime: '09:00',
      slotLabel: 'OTP Audit Slot',
      capacity: 100,
      reservedCount: 0,
      isActive: true,
      receipts: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    createdSlotId = slotIns.insertedId.toString();

    async function createBookingForUser(cookie, email, ticketsCount = 2) {
      const bRes = await fetch(`${BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          siteSlug: 'taj-mahal',
          visitDate: futureDate,
          slotId: createdSlotId,
          tickets: [{ category: 'indianAdult', quantity: ticketsCount }],
          visitorDetails: {
            primaryName: 'Audit Visitor',
            primaryEmail: email,
            primaryPhone: '+919876543210',
          },
        }),
      });
      assert.strictEqual(bRes.status, 201);
      const bJson = await bRes.json();
      createdBookingIds.push(bJson.data.bookingId);
      return bJson.data;
    }

    // 14, 17, 18, 20. Booking with successful payment (via Cashfree signed webhook) + duplicate webhook + duplicate confirmation + QR correctness
    try {
      // Login as sinkUser so registered email is sinkEmail (delivered@resend.dev test sink)
      const sinkLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: sinkEmail, password: 'Password123!' }),
      });
      const sinkCookie = sinkLoginRes.headers.get('set-cookie')?.split(';')[0] || '';
      const bookingInfo = await createBookingForUser(sinkCookie, sinkEmail, 2);

      // Case 16 (pending before payment)
      const preConfLogs = await emailLogsCol
        .find({ bookingReference: bookingInfo.bookingReference, type: 'booking_confirmation' })
        .toArray();
      assert.strictEqual(preConfLogs.length, 0, 'Pending booking sends zero confirmation emails');

      // Attach cashfreeOrderId on pending booking and verify pending webhook sends NO email
      const orderId = `ANVAYA-${bookingInfo.bookingReference}`;
      await bookingsCol.updateOne(
        { _id: new mongoose.Types.ObjectId(bookingInfo.bookingId) },
        { $set: { 'payment.cashfreeOrderId': orderId } }
      );

      const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
      const sendSignedWebhook = async (payloadObj) => {
        const raw = JSON.stringify(payloadObj);
        const timestamp = String(Math.floor(Date.now() / 1000));
        const signature = crypto
          .createHmac('sha256', clientSecret)
          .update(timestamp + raw)
          .digest('base64');
        return fetch(`${BASE_URL}/api/webhooks/cashfree`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-webhook-signature': signature,
            'x-webhook-timestamp': timestamp,
          },
          body: raw,
        });
      };

      // Pending webhook -> NO email
      const pendingHook = await sendSignedWebhook({
        type: 'PAYMENT_PENDING_WEBHOOK',
        data: {
          order: { order_id: orderId, order_amount: bookingInfo.totalAmount, order_status: 'ACTIVE', order_currency: 'INR' },
          payment: { payment_status: 'PENDING', payment_amount: bookingInfo.totalAmount },
        },
      });
      assert.strictEqual(pendingHook.status, 200);
      assert.strictEqual(
        await emailLogsCol.countDocuments({ bookingReference: bookingInfo.bookingReference, type: 'booking_confirmation' }),
        0,
        'Pending payment webhook does NOT send confirmation email'
      );

      // Success webhook -> SENDS confirmation email
      await new Promise((r) => setTimeout(r, 650));
      const successPayload = {
        type: 'PAYMENT_SUCCESS_WEBHOOK',
        data: {
          order: { order_id: orderId, order_amount: bookingInfo.totalAmount, order_status: 'PAID', order_currency: 'INR' },
          payment: {
            payment_status: 'SUCCESS',
            payment_amount: bookingInfo.totalAmount,
            payment_time: new Date().toISOString(),
            payment_group: 'upi',
            cf_payment_id: `CF_OTP_${ts}`,
            bank_reference: 'BANK_REF_OTP',
          },
        },
      };
      const successHook = await sendSignedWebhook(successPayload);
      assert.strictEqual(successHook.status, 200);

      const confirmedBookingDoc = await bookingsCol.findOne({
        _id: new mongoose.Types.ObjectId(bookingInfo.bookingId),
      });
      assert.strictEqual(confirmedBookingDoc.bookingStatus, 'confirmed');
      assert.strictEqual(confirmedBookingDoc.paymentStatus, 'completed');
      assert.ok(confirmedBookingDoc.ticketCode && confirmedBookingDoc.qrCodeDataUrl);

      const postConfLogs = await emailLogsCol
        .find({ bookingReference: bookingInfo.bookingReference, type: 'booking_confirmation' })
        .toArray();
      assert.strictEqual(postConfLogs.length, 1, 'Exactly 1 confirmation email logged after payment success');
      assert.strictEqual(postConfLogs[0].subject, 'ANVAYA – Your Heritage Site Booking Is Confirmed!');
      assert.strictEqual(postConfLogs[0].status, 'sent', 'Live Resend sent confirmation email to sink');

      // Case 17: Duplicate payment webhook -> NO duplicate email
      const dupHook = await sendSignedWebhook(successPayload);
      assert.strictEqual(dupHook.status, 200);
      assert.strictEqual(
        await emailLogsCol.countDocuments({ bookingReference: bookingInfo.bookingReference, type: 'booking_confirmation' }),
        1,
        'Duplicate webhook does not send duplicate confirmation email'
      );

      // Case 18: Refreshing / calling verify endpoint again -> NO duplicate email
      const verifyRefresh = await fetch(
        `${BASE_URL}/api/payments/verify?bookingReference=${bookingInfo.bookingReference}`,
        { headers: { Cookie: sinkCookie } }
      );
      assert.strictEqual(verifyRefresh.status, 200);
      assert.strictEqual(
        await emailLogsCol.countDocuments({ bookingReference: bookingInfo.bookingReference, type: 'booking_confirmation' }),
        1,
        'Confirmation page refresh / verify re-poll does not duplicate email'
      );

      // Case 20: Ticket QR code correctness
      const emailPayload = buildBookingConfirmationEmail({
        booking: confirmedBookingDoc,
        customerName: 'Resend Sink Visitor',
        customerEmail: sinkEmail,
        destinationAddress: 'Agra, Uttar Pradesh, India',
        baseUrl: BASE_URL,
      });
      assert.strictEqual(emailPayload.attachments.length, 1);
      assert.strictEqual(emailPayload.attachments[0].contentId, 'ticket-qr');
      const expectedQr = extractQrAttachment(confirmedBookingDoc.qrCodeDataUrl, confirmedBookingDoc.bookingReference);
      assert.ok(Buffer.compare(emailPayload.attachments[0].content, expectedQr.content) === 0, 'Embedded QR matches exact booking QR');
      assert.ok(emailPayload.html.includes(confirmedBookingDoc.ticketCode));
      assert.ok(emailPayload.html.includes('View Booking') && emailPayload.html.includes('Download Ticket'));

      pass('Cases 14, 16, 17, 18 & 20: Confirmed payment email, pending guard, webhook/refresh idempotency & QR correctness verified');
    } catch (err) {
      fail('Cases 14, 16, 17, 18 & 20: Booking confirmation & idempotency', err);
    }

    // 15. Booking with failed payment -> NO confirmation email sent
    try {
      const failBooking = await createBookingForUser(visitorCookie, visitorEmail, 1);
      const failOrderId = `ANVAYA-${failBooking.bookingReference}`;
      await bookingsCol.updateOne(
        { _id: new mongoose.Types.ObjectId(failBooking.bookingId) },
        { $set: { 'payment.cashfreeOrderId': failOrderId } }
      );

      const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
      const failRaw = JSON.stringify({
        type: 'PAYMENT_FAILED_WEBHOOK',
        data: {
          order: { order_id: failOrderId, order_amount: failBooking.totalAmount, order_status: 'ACTIVE', order_currency: 'INR' },
          payment: { payment_status: 'FAILED', payment_amount: failBooking.totalAmount, payment_message: 'Bank declined' },
        },
      });
      const timestamp = String(Math.floor(Date.now() / 1000));
      const sig = crypto.createHmac('sha256', clientSecret).update(timestamp + failRaw).digest('base64');
      const hookRes = await fetch(`${BASE_URL}/api/webhooks/cashfree`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-webhook-signature': sig, 'x-webhook-timestamp': timestamp },
        body: failRaw,
      });
      assert.strictEqual(hookRes.status, 200);
      assert.strictEqual(
        await emailLogsCol.countDocuments({ bookingReference: failBooking.bookingReference, type: 'booking_confirmation' }),
        0
      );
      pass('Case 15: Failed payment sends zero confirmation emails');
    } catch (err) {
      fail('Case 15: Failed payment', err);
    }

    // 19. Email delivery failure preserves booking success & enables safe retry
    try {
      const failEmailBooking = await createBookingForUser(visitorCookie, visitorEmail, 1);
      const qrDataUrl = await generateTicketQRCode({
        bookingReference: failEmailBooking.bookingReference,
        ticketCode: `TKT-${ts}-FAILTEST`,
        siteSlug: 'taj-mahal',
        visitDate: futureDate,
        timeSlot: { startTime: '06:00', endTime: '09:00' },
        totalTickets: 1,
      });
      await bookingsCol.updateOne(
        { _id: new mongoose.Types.ObjectId(failEmailBooking.bookingId) },
        {
          $set: {
            bookingStatus: 'confirmed',
            paymentStatus: 'completed',
            paymentMethod: 'cashfree',
            ticketCode: `TKT-${ts}-FAILTEST`,
            qrCodeDataUrl: qrDataUrl,
          },
        }
      );

      const failDispatch = await sendPostPaymentBookingEmails(failEmailBooking.bookingId, null, {
        forceLiveSend: true,
        resendClient: {
          emails: {
            send: async () => ({ data: null, error: { name: 'ResendOutage', message: 'Simulated Resend API failure' } }),
          },
        },
      });
      assert.strictEqual(failDispatch.confirmation.success, false);

      const bookingAfterFail = await bookingsCol.findOne({
        _id: new mongoose.Types.ObjectId(failEmailBooking.bookingId),
      });
      assert.strictEqual(bookingAfterFail.bookingStatus, 'confirmed', 'Booking stays confirmed on email failure');
      assert.strictEqual(bookingAfterFail.paymentStatus, 'completed', 'Payment stays completed on email failure');
      assert.strictEqual(bookingAfterFail.notifications.confirmationEmailStatus, 'failed');

      // Calling sendPostPaymentBookingEmails again does not spam on refresh when already failed
      const autoReattempt = await sendPostPaymentBookingEmails(failEmailBooking.bookingId);
      assert.strictEqual(autoReattempt.confirmation, null);

      // Safe admin retry succeeds & updates both Booking and EmailLog
      const retryRes = await retryBookingNotification(
        failEmailBooking.bookingId,
        'booking_confirmation',
        null,
        null,
        {
          resendClient: {
            emails: {
              send: async () => ({ data: { id: 're_retry_success_123' }, error: null }),
            },
          },
        }
      );
      assert.strictEqual(retryRes.success, true);
      const bookingAfterRetry = await bookingsCol.findOne({
        _id: new mongoose.Types.ObjectId(failEmailBooking.bookingId),
      });
      assert.strictEqual(bookingAfterRetry.notifications.confirmationEmailStatus, 'sent');
      assert.strictEqual(bookingAfterRetry.notifications.confirmationEmailId, 're_retry_success_123');
      pass('Case 19: Email failure keeps booking confirmed, saves failed status & supports safe retry');
    } catch (err) {
      fail('Case 19: Email delivery failure & safe retry', err);
    }

    // 21. Admin notification permissions & OTP secrecy
    try {
      const unauth = await fetch(`${BASE_URL}/api/admin/emails`);
      assert.strictEqual(unauth.status, 401);

      const visitorRes = await fetch(`${BASE_URL}/api/admin/emails`, {
        headers: { Cookie: visitorCookie },
      });
      assert.strictEqual(visitorRes.status, 403);

      const adminRes = await fetch(`${BASE_URL}/api/admin/emails?type=password_reset_otp`, {
        headers: { Cookie: adminCookie },
      });
      assert.strictEqual(adminRes.status, 200);
      const adminJson = await adminRes.json();
      assert.strictEqual(adminJson.success, true);
      const rawJsonText = JSON.stringify(adminJson);
      assert.ok(!rawJsonText.includes('otpHash') && !rawJsonText.includes('otpSalt') && !rawJsonText.includes('492817'), 'Admin API never exposes OTPs or hashes');
      for (const l of adminJson.data.logs) {
        if (l.type === 'password_reset_otp') {
          assert.strictEqual(l.canRetry, false, 'Admin cannot retry password_reset_otp logs');
        }
      }
      pass('Case 21: Admin notification RBAC, OTP secrecy & non-replayability verified');
    } catch (err) {
      fail('Case 21: Admin notification permissions', err);
    }

    // 22. OTP request rate limiting enforcement
    try {
      const rateLimitEmail = `ratelimit-otp-${ts}@anvaya.test`;
      for (let i = 1; i <= 5; i++) {
        const okRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.77' },
          body: JSON.stringify({ email: rateLimitEmail }),
        });
        assert.strictEqual(okRes.status, 200, `OTP request ${i}/5 allowed`);
      }
      const blockedRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.77' },
        body: JSON.stringify({ email: rateLimitEmail }),
      });
      assert.strictEqual(blockedRes.status, 429, '6th OTP request rate-limited with HTTP 429');
      const blockedJson = await blockedRes.json();
      assert.strictEqual(blockedJson.code, 'RATE_LIMITED');
      pass('Case 22: Rate limiting on OTP requests enforced (HTTP 429)');
    } catch (err) {
      fail('Case 22: OTP request rate limiting', err);
    }
  } finally {
    try {
      if (createdBookingIds.length > 0) {
        await bookingsCol.deleteMany({
          _id: { $in: createdBookingIds.map((id) => new mongoose.Types.ObjectId(id)) },
        });
      }
      if (createdSlotId) {
        await slotsCol.deleteOne({ _id: new mongoose.Types.ObjectId(createdSlotId) });
      }
      await otpCol.deleteMany({
        email: { $in: [visitorEmail, adminEmail, sinkEmail, restrictedExternalEmail] },
      });
      await emailLogsCol.deleteMany({
        recipient: {
          $in: [visitorEmail, adminEmail, sinkEmail, restrictedExternalEmail, 'another.user@gmail.com'],
        },
      });
      await usersCol.deleteMany({
        email: { $in: [visitorEmail, adminEmail, sinkEmail, restrictedExternalEmail] },
      });
    } catch {}
  }

  console.log('\n================================================================');
  console.log(`OTP & BOOKING EMAIL AUDIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    throw new Error(`${failed} OTP & booking email audit assertions failed!`);
  }
}

if (process.argv[1] && process.argv[1].endsWith('otp-and-booking-email-audit.mjs')) {
  runOtpAndBookingEmailAudit()
    .then(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
