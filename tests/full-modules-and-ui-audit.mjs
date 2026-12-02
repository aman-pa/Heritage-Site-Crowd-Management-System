/**
 * ANVAYA – Full Module-by-Module Functional, Language (10 Languages), and Theme Audit
 *
 * Exercises every Admin module, every User/Visitor module, dynamic site booking,
 * fixed heritageSite/paymentStatus analytics, 10-language translation coverage,
 * and dark/light mode support.
 */

import assert from 'assert';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, translateKey } from '../lib/translations.js';
import { PHRASE_TRANSLATIONS, translateDynamicText } from '../lib/domTranslations.js';
import { sendPostPaymentBookingEmails } from '../lib/bookingEmails.js';
import { generateOtpSalt, hashOtp } from '../lib/otp.js';

try {
  process.loadEnvFile('.env.local');
} catch {}

const BASE_URL = process.env.TEST_APP_URL || 'http://127.0.0.1:3015';
const MONGO_URI = process.env.MONGODB_URI;

export async function runFullModulesAudit() {
  console.log('\n================================================================');
  console.log('ANVAYA: FULL MODULE, 10-LANGUAGE & THEME END-TO-END AUDIT');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function recordPass(desc) {
    passed++;
    console.log(`[PASS] ${desc}`);
  }

  function recordFail(desc, err) {
    failed++;
    console.error(`[FAIL] ${desc}:`, err?.message || err);
  }

  // -------------------------------------------------------------
  // 1. 10-Language Translation & Theme Configuration Verification
  // -------------------------------------------------------------
  try {
    assert.strictEqual(SUPPORTED_LANGUAGES.length, 10, 'Exactly 10 major languages supported');
    const expectedCodes = ['en', 'hi', 'bn', 'te', 'mr', 'ta', 'fr', 'es', 'de', 'ja'];
    assert.deepStrictEqual(
      SUPPORTED_LANGUAGES.map((l) => l.code),
      expectedCodes,
      'Includes 10 major Indian and international languages'
    );

    const requiredKeys = Object.keys(TRANSLATIONS.en);
    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = TRANSLATIONS[lang.code];
      assert.ok(dict, `Translation dictionary exists for ${lang.code}`);
      for (const k of requiredKeys) {
        assert.ok(
          typeof dict[k] === 'string' && dict[k].trim().length > 0,
          `Missing translation key "${k}" in language "${lang.code}"`
        );
      }
    }
    assert.notStrictEqual(translateKey('hi', 'nav.home'), 'Home', 'Hindi translation differs from English');
    assert.notStrictEqual(translateKey('ja', 'nav.home'), 'Home', 'Japanese translation differs from English');
    assert.strictEqual(
      translateKey('en', 'dashboard.greeting'),
      'Welcome',
      'English dashboard greeting uses Welcome instead of Namaste'
    );

    // Verify full-page DOM translation catalog covers all 9 target languages and dynamic templates
    const targetLangs = ['hi', 'bn', 'te', 'mr', 'ta', 'fr', 'es', 'de', 'ja'];
    for (const [phrase, translations] of Object.entries(PHRASE_TRANSLATIONS)) {
      for (const code of targetLangs) {
        assert.ok(
          typeof translations[code] === 'string' && translations[code].trim().length > 0,
          `Missing DOM phrase translation for "${phrase}" in "${code}"`
        );
      }
    }
    for (const code of targetLangs) {
      assert.notStrictEqual(
        translateDynamicText(code, 'Featured Heritage Monuments'),
        'Featured Heritage Monuments',
        `Translates page heading in ${code}`
      );
      assert.notStrictEqual(
        translateDynamicText(code, 'Old Delhi, Delhi'),
        'Old Delhi, Delhi',
        `Translates monument city/state pair in ${code}`
      );
      assert.notStrictEqual(
        translateDynamicText(code, 'Sun Temple Konark'),
        'Sun Temple Konark',
        `Translates monument title in ${code}`
      );
      assert.notStrictEqual(
        translateDynamicText(code, 'All States (6 monuments)'),
        'All States (6 monuments)',
        `Translates filter template in ${code}`
      );
      assert.notStrictEqual(
        translateDynamicText(code, '32 seats left'),
        '32 seats left',
        `Translates slot seat count in ${code}`
      );
      assert.notStrictEqual(
        translateDynamicText(code, 'Pay ₹250 via Cashfree'),
        'Pay ₹250 via Cashfree',
        `Translates payment CTA in ${code}`
      );
      assert.strictEqual(
        translateDynamicText(code, 'ANV-20261202-123456'),
        'ANV-20261202-123456',
        `Preserves booking reference in ${code}`
      );
      assert.strictEqual(
        translateDynamicText(code, 'visitor@example.com'),
        'visitor@example.com',
        `Preserves email addresses in ${code}`
      );
    }
    recordPass('MOD 1: 10-language translation & full-DOM phrase catalog verified across all keys');
  } catch (err) {
    recordFail('MOD 1: 10-language translation catalog', err);
  }

  try {
    const twConfig = fs.readFileSync(path.join(process.cwd(), 'tailwind.config.js'), 'utf8');
    assert.ok(twConfig.includes("darkMode: 'class'"), 'Tailwind darkMode class enabled');
    const globalsCss = fs.readFileSync(path.join(process.cwd(), 'app', 'globals.css'), 'utf8');
    assert.ok(globalsCss.includes('html.dark'), 'Dark mode styles defined in globals.css');
    const navbarSrc = fs.readFileSync(path.join(process.cwd(), 'components', 'navigation', 'Navbar.jsx'), 'utf8');
    assert.ok(navbarSrc.includes('LanguageToggle') && navbarSrc.includes('ThemeToggle'), 'Navbar includes both LanguageToggle and ThemeToggle');
    const langCtxSrc = fs.readFileSync(path.join(process.cwd(), 'context', 'LanguageContext.jsx'), 'utf8');
    assert.ok(langCtxSrc.includes('DomTranslator'), 'LanguageProvider mounts automatic DomTranslator');
    const domTransSrc = fs.readFileSync(path.join(process.cwd(), 'components', 'i18n', 'DomTranslator.jsx'), 'utf8');
    assert.ok(domTransSrc.includes("startsWith('/admin')"), 'DomTranslator keeps admin enclave strictly in English');
    const adminHeaderSrc = fs.readFileSync(path.join(process.cwd(), 'components', 'admin', 'AdminHeader.jsx'), 'utf8');
    assert.ok(adminHeaderSrc.includes('ThemeToggle'), 'AdminHeader includes ThemeToggle');
    recordPass('MOD 2: Dark/Light theme toggle, Language toggle, and DomTranslator wired into UI');
  } catch (err) {
    recordFail('MOD 2: Dark/Light theme & UI wiring', err);
  }

  // -------------------------------------------------------------
  // 2. Live HTTP & Database Module Tests (if server & DB available)
  // -------------------------------------------------------------
  if (!MONGO_URI) {
    throw new Error('MONGODB_URI is required to run full module audit');
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(MONGO_URI);
  }
  const db = mongoose.connection.db;
  const usersCollection = db.collection('users');
  const sitesCollection = db.collection('heritagesites');
  const slotsCollection = db.collection('timeslots');
  const bookingsCollection = db.collection('bookings');

  const ts = Date.now();
  const visitorEmail = `mod-visitor-${ts}@anvaya.test`;
  const adminEmail = `mod-admin-${ts}@anvaya.gov.in`;
  const staffEmail = `mod-staff-${ts}@anvaya.gov.in`;
  const customSiteSlug = `mod-site-${ts}`;
  const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  let createdSiteId = null;
  let createdBookingId = null;
  let createdSlotId = null;

  try {
    // Helper: register and optionally promote
    async function registerAndLogin(name, email, role = 'visitor') {
      const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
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
      assert.strictEqual(regRes.status, 201, `Registered ${email}`);
      const regData = await regRes.json();
      const userId = regData.data.user.id;
      let cookie = regRes.headers.get('set-cookie')?.split(';')[0] || '';

      if (role !== 'visitor') {
        await usersCollection.updateOne(
          { _id: new mongoose.Types.ObjectId(userId) },
          { $set: { role, isActive: true } }
        );
        const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'Password123!' }),
        });
        assert.strictEqual(loginRes.status, 200, `Logged in ${role} ${email}`);
        cookie = loginRes.headers.get('set-cookie')?.split(';')[0] || '';
      }
      return { userId, cookie };
    }

    const visitor = await registerAndLogin('Module Visitor', visitorEmail, 'visitor');
    const admin = await registerAndLogin('Module Admin', adminEmail, 'admin');
    const staff = await registerAndLogin('Module Staff', staffEmail, 'staff');

    // MOD 3: Public & User Mode Pages return HTTP 200
    try {
      const publicRoutes = ['/', '/explore', '/crowd-status', '/about', '/sites/taj-mahal', '/sites/taj-mahal/book', '/login', '/register'];
      for (const route of publicRoutes) {
        const res = await fetch(`${BASE_URL}${route}`);
        assert.strictEqual(res.status, 200, `Public route ${route} returned 200`);
      }

      const visitorPages = ['/dashboard', '/profile', '/account/refunds'];
      for (const route of visitorPages) {
        const res = await fetch(`${BASE_URL}${route}`, { headers: { Cookie: visitor.cookie } });
        assert.strictEqual(res.status, 200, `Visitor page ${route} returned 200`);
      }

      const adminPages = ['/admin', '/admin/sites', '/admin/bookings', '/admin/refunds', '/admin/slots', '/admin/crowd', '/admin/users', '/admin/users?role=staff', '/admin/notifications', '/admin/reports', '/admin/settings'];
      for (const route of adminPages) {
        const res = await fetch(`${BASE_URL}${route}`, { headers: { Cookie: admin.cookie } });
        assert.strictEqual(res.status, 200, `Admin page ${route} returned 200`);
      }
      recordPass('MOD 3: All Public, Visitor, and Admin UI routes render cleanly (HTTP 200)');
    } catch (err) {
      recordFail('MOD 3: UI routes render verification', err);
    }

    // MOD 4: Admin Users & Staff Filtering + Profile History
    try {
      const staffListRes = await fetch(`${BASE_URL}/api/admin/users?role=staff`, {
        headers: { Cookie: admin.cookie },
      });
      assert.strictEqual(staffListRes.status, 200);
      const staffData = await staffListRes.json();
      assert.ok(
        staffData.data.users.some((u) => u.email === staffEmail && u.role === 'staff'),
        'Admin staff filter returns created staff user'
      );
      assert.ok(
        staffData.data.users.every((u) => u.role === 'staff'),
        'Admin staff filter excludes non-staff roles'
      );

      const userDossierRes = await fetch(`${BASE_URL}/api/admin/users/${visitor.userId}`, {
        headers: { Cookie: admin.cookie },
      });
      assert.strictEqual(userDossierRes.status, 200);
      const userDossier = await userDossierRes.json();
      assert.strictEqual(userDossier.data.user.email, visitorEmail);
      recordPass('MOD 4: Admin Users & Staff filtering + visitor dossier verified');
    } catch (err) {
      recordFail('MOD 4: Admin Users & Staff filtering', err);
    }

    // MOD 5: Visitor Profile & Password Update
    try {
      const profPatch = await fetch(`${BASE_URL}/api/users/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: visitor.cookie },
        body: JSON.stringify({ name: 'Updated Module Visitor', phone: '+919999988888', nationality: 'SAARC' }),
      });
      assert.strictEqual(profPatch.status, 200);
      const profData = await profPatch.json();
      assert.strictEqual(profData.data.user.name, 'Updated Module Visitor');
      recordPass('MOD 5: Visitor profile update verified');
    } catch (err) {
      recordFail('MOD 5: Visitor profile update', err);
    }

    // MOD 6: Dynamic Admin-Created Monument + Slot Creation + Booking + Completed Payment Analytics
    try {
      // Create dynamic site via Admin API
      const createSiteRes = await fetch(`${BASE_URL}/api/admin/sites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
        body: JSON.stringify({
          name: 'Hawa Mahal Dynamic Test',
          slug: customSiteSlug,
          tagline: 'Palace of Winds',
          description: 'Five-story pink sandstone facade built in Jaipur for royal observation.',
          historicalBackground: 'Constructed in 1799 by Maharaja Sawai Pratap Singh.',
          state: 'Rajasthan',
          city: 'Jaipur',
          category: 'Forts & Palaces',
          entryFee: { indianAdult: 50, saarcBimstec: 50, foreignerAdult: 200, child: 0, mausoleumSupplement: 0 },
          isActive: true,
        }),
      });
      assert.strictEqual(createSiteRes.status, 201, 'Dynamic site created by admin');
      const createdSiteData = await createSiteRes.json();
      createdSiteId = createdSiteData.data.id;

      // Availability auto-seeding for newly created dynamic site
      const availRes = await fetch(`${BASE_URL}/api/availability?site=${customSiteSlug}&date=${futureDate}`);
      assert.strictEqual(availRes.status, 200, 'Dynamic site availability returns 200');
      const availData = await availRes.json();
      assert.ok(availData.data.slots.length > 0, 'Availability auto-seeded slots for dynamic site');
      const slotId = availData.data.slots[0].id;
      createdSlotId = slotId;

      // Visitor books dynamic site
      const bookRes = await fetch(`${BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: visitor.cookie },
        body: JSON.stringify({
          siteSlug: customSiteSlug,
          visitDate: futureDate,
          slotId,
          tickets: [{ category: 'indianAdult', quantity: 2 }],
          visitorDetails: { primaryName: 'Updated Module Visitor', primaryEmail: visitorEmail },
        }),
      });
      assert.strictEqual(bookRes.status, 201, 'Dynamic site booking created with 201');
      const bookData = await bookRes.json();
      createdBookingId = bookData.data.bookingId;
      assert.strictEqual(bookData.data.totalAmount, 100, 'Server calculated tariff ₹100 for dynamic site');

      // Simulate Cashfree 'completed' payment status on booking
      await bookingsCollection.updateOne(
        { _id: new mongoose.Types.ObjectId(createdBookingId) },
        {
          $set: {
            bookingStatus: 'confirmed',
            paymentStatus: 'completed',
            paymentMethod: 'cashfree',
            'payment.cfPaymentId': 'CF_MOD6_TXN_998877',
            'payment.paymentMethod': 'upi',
            'payment.paidAt': new Date(),
          },
        }
      );

      // Verify post-payment confirmation + receipt email dispatch and atomic idempotency
      const emailDispatchFirst = await sendPostPaymentBookingEmails(createdBookingId);
      assert.ok(emailDispatchFirst.confirmation, 'Confirmation email dispatched on verified confirmed booking');
      assert.ok(emailDispatchFirst.receipt, 'Payment receipt email dispatched on verified confirmed booking');
      const emailDispatchSecond = await sendPostPaymentBookingEmails(createdBookingId);
      assert.strictEqual(emailDispatchSecond.confirmation, null, 'Duplicate call does not re-send confirmation email');
      assert.strictEqual(emailDispatchSecond.receipt, null, 'Duplicate call does not re-send receipt email');

      // Verify /api/bookings returns siteSlug & refund fields
      const listBookingsRes = await fetch(`${BASE_URL}/api/bookings`, { headers: { Cookie: visitor.cookie } });
      assert.strictEqual(listBookingsRes.status, 200);
      const listBookings = await listBookingsRes.json();
      const matchedBooking = listBookings.data.bookings.find((b) => b.id === createdBookingId);
      assert.ok(matchedBooking, 'Visitor booking appears in /api/bookings');
      assert.strictEqual(matchedBooking.siteSlug, customSiteSlug, '/api/bookings includes siteSlug');
      assert.ok('refund' in matchedBooking, '/api/bookings includes refund field');

      // Verify Admin Sites bookingCount includes heritageSite bookings
      const adminSitesRes = await fetch(`${BASE_URL}/api/admin/sites?search=${customSiteSlug}`, {
        headers: { Cookie: admin.cookie },
      });
      const adminSitesData = await adminSitesRes.json();
      assert.strictEqual(adminSitesData.data.sites[0].bookingCount, 1, 'Admin sites list reports accurate bookingCount=1');

      // Verify Admin Bookings filter by siteSlug and paymentStatus=paid includes 'completed'
      const adminBookRes = await fetch(`${BASE_URL}/api/admin/bookings?siteSlug=${customSiteSlug}&paymentStatus=paid`, {
        headers: { Cookie: admin.cookie },
      });
      const adminBookData = await adminBookRes.json();
      assert.strictEqual(adminBookData.data.bookings.length, 1, 'Admin bookings filter matches heritageSite & completed payment');
      assert.strictEqual(adminBookData.data.bookings[0].siteSlug, customSiteSlug);

      // Verify Admin Overview & Reports include 'completed' payments and non-null site slug
      const [overviewRes, reportsRes, csvRes] = await Promise.all([
        fetch(`${BASE_URL}/api/admin/overview?range=7d`, { headers: { Cookie: admin.cookie } }),
        fetch(`${BASE_URL}/api/admin/reports?range=7d`, { headers: { Cookie: admin.cookie } }),
        fetch(`${BASE_URL}/api/admin/reports/export?siteSlug=${customSiteSlug}`, { headers: { Cookie: admin.cookie } }),
      ]);
      const overviewJson = await overviewRes.json();
      const reportsJson = await reportsRes.json();
      const csvText = await csvRes.text();

      assert.ok(overviewJson.data.metrics.totalRevenue >= 100, 'Admin overview revenue counts completed Cashfree bookings');
      assert.ok(
        overviewJson.data.charts.bookingsBySite.some((s) => s.slug === customSiteSlug),
        'Admin overview bookingsBySite resolves heritageSite slug (not null)'
      );
      assert.ok(
        reportsJson.data.sitePopularity.some((s) => s.slug === customSiteSlug && s.revenue >= 100),
        'Admin reports sitePopularity includes completed revenue and slug'
      );
      assert.ok(csvText.includes(customSiteSlug), 'CSV export filters by heritageSite and outputs monument slug');

      // Verify cancel on 'completed' booking restores slot and marks refunded
      const cancelRes = await fetch(`${BASE_URL}/api/bookings/${createdBookingId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: visitor.cookie },
        body: JSON.stringify({ reason: 'Module test cancellation' }),
      });
      assert.strictEqual(cancelRes.status, 200, 'Visitor cancellation succeeds on completed payment');
      const cancelJson = await cancelRes.json();
      assert.strictEqual(cancelJson.data.booking.paymentStatus, 'refunded', 'Cancelled completed-payment booking transitions to refunded');
      assert.strictEqual(cancelJson.data.booking.cancellation.refundAmount, 100);

      // Verify ticket page renders HTTP 200 even after cancellation
      const ticketRes = await fetch(`${BASE_URL}/tickets/${bookData.data.bookingReference}`, {
        headers: { Cookie: visitor.cookie },
      });
      assert.strictEqual(ticketRes.status, 200, 'Ticket page loads cleanly for cancelled booking');

      recordPass('MOD 6: Dynamic site booking, analytics aggregations, CSV export, and completed-payment cancel verified');
    } catch (err) {
      recordFail('MOD 6: Dynamic site, analytics & booking lifecycle', err);
    }

    // -------------------------------------------------------------
    // 7. Resend Email Integration & 6-Digit Email OTP Password Recovery
    // -------------------------------------------------------------
    try {
      const [loginHtmlRes, forgotUiRes, resetUiRes, legacyGetResetRes] = await Promise.all([
        fetch(`${BASE_URL}/login`),
        fetch(`${BASE_URL}/forgot-password`),
        fetch(`${BASE_URL}/reset-password`),
        fetch(`${BASE_URL}/api/auth/reset-password?token=legacytoken123456789012345678901234`),
      ]);
      assert.strictEqual(loginHtmlRes.status, 200);
      assert.strictEqual(forgotUiRes.status, 200);
      assert.strictEqual(resetUiRes.status, 200);
      assert.strictEqual(legacyGetResetRes.status, 410, 'Legacy reset link validation endpoint is disabled');
      const loginHtml = await loginHtmlRes.text();
      assert.ok(loginHtml.includes('/forgot-password'), 'Login page contains link to Forgot Password');

      // Invalid email format rejected
      const invalidEmailOtpRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-a-valid-email' }),
      });
      assert.strictEqual(invalidEmailOtpRes.status, 400, 'Invalid email format rejected');

      // Anti-enumeration check: identical 200 response for non-existent vs existing email
      const unknownForgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `nonexistent-${ts}@anvaya.test` }),
      });
      const existingForgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(unknownForgotRes.status, 200);
      assert.strictEqual(existingForgotRes.status, 200);
      const unknownJson = await unknownForgotRes.json();
      const existingJson = await existingForgotRes.json();
      assert.strictEqual(unknownJson.message, existingJson.message, 'Forgot password preserves anti-enumeration');
      assert.ok(!JSON.stringify(existingJson).includes('otp'), 'Plaintext OTP never returned in API response');

      // Verify hashed OTP & 5-minute expiry stored cleanly in OtpVerification collection
      const otpCol = db.collection('otpverifications');
      const firstOtpRecord = await otpCol.findOne(
        { email: visitorEmail, purpose: 'PASSWORD_RESET', status: 'pending' },
        { sort: { createdAt: -1 } }
      );
      assert.ok(firstOtpRecord, 'OtpVerification record created for PASSWORD_RESET');
      assert.ok(firstOtpRecord.otpHash && firstOtpRecord.otpHash.length === 64, 'Stores 64-char HMAC hash of OTP');
      const otpTtlMs = new Date(firstOtpRecord.expiresAt).getTime() - Date.now();
      assert.ok(otpTtlMs > 3 * 60 * 1000 && otpTtlMs <= 5 * 60 * 1000 + 5000, 'OTP expiration set to 5 minutes');

      // Verify Resend OTP issues new OTP and invalidates previous OTP
      const resendOtpRes = await fetch(`${BASE_URL}/api/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(resendOtpRes.status, 200, 'Resend OTP succeeds');
      const updatedFirstOtp = await otpCol.findOne({ _id: firstOtpRecord._id });
      assert.strictEqual(updatedFirstOtp.status, 'invalidated', 'Old OTP invalidated after resend');

      // Test expired OTP rejection
      const expiredSalt = generateOtpSalt();
      const expiredOtpHash = hashOtp('112233', expiredSalt, visitorEmail, 'PASSWORD_RESET');
      await otpCol.updateOne(
        { email: visitorEmail, status: 'pending' },
        {
          $set: {
            otpHash: expiredOtpHash,
            otpSalt: expiredSalt,
            expiresAt: new Date(Date.now() - 60 * 1000),
          },
        }
      );
      const expiredVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: '112233' }),
      });
      assert.strictEqual(expiredVerifyRes.status, 400, 'Expired OTP rejected');

      // Issue fresh OTP via API & test >5 incorrect attempts lock
      const lockReqRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(lockReqRes.status, 200);
      const lockSalt = generateOtpSalt();
      const knownLockOtp = '654321';
      await otpCol.updateOne(
        { email: visitorEmail, status: 'pending' },
        {
          $set: {
            otpHash: hashOtp(knownLockOtp, lockSalt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: lockSalt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );
      for (let attempt = 1; attempt <= 5; attempt++) {
        const badRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: visitorEmail, otp: '000000' }),
        });
        assert.strictEqual(badRes.status, 400, `Incorrect OTP attempt ${attempt} rejected`);
      }
      // 6th attempt even with correct OTP must fail because OTP is locked after 5 failed attempts
      const lockedRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: knownLockOtp }),
      });
      assert.strictEqual(lockedRes.status, 400, 'OTP locked after 5 incorrect attempts');

      // Issue final valid OTP, verify it, and test single-use + reset password
      const finalReqRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail }),
      });
      assert.strictEqual(finalReqRes.status, 200);
      const validSalt = generateOtpSalt();
      const validOtp = '482910';
      await otpCol.updateOne(
        { email: visitorEmail, status: 'pending' },
        {
          $set: {
            otpHash: hashOtp(validOtp, validSalt, visitorEmail, 'PASSWORD_RESET'),
            otpSalt: validSalt,
            attemptCount: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        }
      );

      // Cannot reset password without OTP verification
      const unauthResetRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken: 'f'.repeat(64),
          newPassword: 'NewPass2026!',
          confirmPassword: 'NewPass2026!',
        }),
      });
      assert.strictEqual(unauthResetRes.status, 400, 'Reset blocked without valid OTP verification');

      // Verify valid OTP
      const verifyOkRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: validOtp }),
      });
      assert.strictEqual(verifyOkRes.status, 200, 'Valid 6-digit OTP verified');
      const verifyOkJson = await verifyOkRes.json();
      const resetAuthorizationToken = verifyOkJson.data?.resetAuthorizationToken;
      assert.ok(resetAuthorizationToken && resetAuthorizationToken.length >= 64, 'Issued short-lived single-use reset authorization token');

      // Reusing same OTP immediately fails (single-use)
      const otpReplayRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, otp: validOtp }),
      });
      assert.strictEqual(otpReplayRes.status, 400, 'OTP cannot be reused after successful verification');

      // Reject mismatched confirmation password
      const mismatchRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken,
          newPassword: 'NewPass2026!',
          confirmPassword: 'OtherPass2026!',
        }),
      });
      assert.strictEqual(mismatchRes.status, 400);

      // Succeed with valid resetAuthorizationToken + strong password
      const resetOkRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken,
          newPassword: 'NewPass2026!',
          confirmPassword: 'NewPass2026!',
        }),
      });
      assert.strictEqual(resetOkRes.status, 200);

      // Single-use check: reusing the exact same reset authorization token must fail with 400
      const replayRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken,
          newPassword: 'AnotherPass2026!',
          confirmPassword: 'AnotherPass2026!',
        }),
      });
      assert.strictEqual(replayRes.status, 400, 'Reset authorization token is strictly single-use');

      // Old password fails; new password logs in cleanly
      const oldLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, password: 'Password123!' }),
      });
      assert.strictEqual(oldLoginRes.status, 401, 'Old password invalid after reset');

      const newLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: visitorEmail, password: 'NewPass2026!' }),
      });
      assert.strictEqual(newLoginRes.status, 200, 'New password succeeds on login');

      // Check EmailLog records were tracked cleanly for welcome, OTP reset, password change, confirmation, receipt & cancellation
      const emailLogsCol = db.collection('emaillogs');
      const emailLogs = await emailLogsCol.find({ recipient: visitorEmail }).toArray();
      const loggedTypes = new Set(emailLogs.map((l) => l.type));
      assert.ok(loggedTypes.has('welcome'), 'EmailLog records welcome email');
      assert.ok(loggedTypes.has('password_reset_otp'), 'EmailLog records password_reset_otp delivery status');
      assert.ok(loggedTypes.has('password_changed'), 'EmailLog records password_changed notification');
      assert.ok(loggedTypes.has('booking_confirmation'), 'EmailLog records booking_confirmation delivery status');
      assert.ok(loggedTypes.has('payment_receipt'), 'EmailLog records payment_receipt delivery status');
      assert.ok(loggedTypes.has('booking_cancellation'), 'EmailLog records booking_cancellation notification');

      // Verify Admin Email Notification Portal API RBAC, Test Endpoint (delivered@resend.dev), & Retry Safety
      const unauthAdminEmailRes = await fetch(`${BASE_URL}/api/admin/emails`);
      assert.strictEqual(unauthAdminEmailRes.status, 401);
      const visitorAdminEmailRes = await fetch(`${BASE_URL}/api/admin/emails`, {
        headers: { Cookie: visitor.cookie },
      });
      assert.strictEqual(visitorAdminEmailRes.status, 403);

      const adminEmailListRes = await fetch(`${BASE_URL}/api/admin/emails`, {
        headers: { Cookie: admin.cookie },
      });
      assert.strictEqual(adminEmailListRes.status, 200);
      const adminEmailJson = await adminEmailListRes.json();
      assert.strictEqual(adminEmailJson.data.serviceStatus.testingMode, true);

      const testEmailSendRes = await fetch(`${BASE_URL}/api/admin/emails/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
        body: JSON.stringify({ recipient: 'delivered@resend.dev' }),
      });
      assert.strictEqual(testEmailSendRes.status, 200, 'Admin test email succeeds for delivered@resend.dev');
      const testEmailSendJson = await testEmailSendRes.json();
      assert.strictEqual(testEmailSendJson.data.status, 'SENT');
      assert.ok(testEmailSendJson.data.emailId, 'Resend returned real message ID');

      // Verify password_reset_otp logs cannot be replayed by Admin retry
      const pwResetOtpLog = emailLogs.find((l) => l.type === 'password_reset_otp');
      const blockedRetryRes = await fetch(`${BASE_URL}/api/admin/emails/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
        body: JSON.stringify({ logId: pwResetOtpLog._id.toString() }),
      });
      assert.strictEqual(blockedRetryRes.status, 400, 'Admin retry strictly refuses password_reset_otp replay');

      // Verify already SENT logs cannot be duplicated by retry
      if (testEmailSendJson.data.logId) {
        const dupRetryRes = await fetch(`${BASE_URL}/api/admin/emails/retry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
          body: JSON.stringify({ logId: testEmailSendJson.data.logId }),
        });
        assert.strictEqual(dupRetryRes.status, 409, 'Admin retry refuses duplicating SENT logs');
      }

      recordPass('MOD 7: Welcome, Email OTP Forgot/Reset/Changed password, Cancellation emails, Admin Email Portal & Resend verified');
    } catch (err) {
      recordFail('MOD 7: Resend email & Email OTP Forgot/Reset password flow', err);
    }
  } finally {
    // Clean up all temporary module & audit test fixtures cleanly
    try {
      if (createdBookingId) {
        await bookingsCollection.deleteOne({ _id: new mongoose.Types.ObjectId(createdBookingId) });
      }
      await slotsCollection.deleteMany({ heritageSite: customSiteSlug });
      if (createdSiteId) {
        await sitesCollection.deleteOne({ _id: new mongoose.Types.ObjectId(createdSiteId) });
      }
      await db.collection('otpverifications').deleteMany({
        email: { $in: [visitorEmail, adminEmail, staffEmail] },
      });
      await db.collection('emaillogs').deleteMany({
        $or: [
          { recipient: { $in: [visitorEmail, adminEmail, staffEmail, 'delivered@resend.dev'] } },
          { recipient: /\.(test|local)$/i },
        ],
      });
      await usersCollection.deleteMany({
        email: { $in: [visitorEmail, adminEmail, staffEmail] },
      });
    } catch {}
  }

  console.log('\n================================================================');
  console.log(`FULL MODULE & UI AUDIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    throw new Error(`${failed} module assertions failed!`);
  }
}

if (process.argv[1] && process.argv[1].endsWith('full-modules-and-ui-audit.mjs')) {
  runFullModulesAudit()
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
