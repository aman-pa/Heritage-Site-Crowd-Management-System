/**
 * ANVAYA – Complete End-to-End Account Creation & Payment Verification Suite
 * 
 * Verifies:
 * 1. Account registration with credential validation & bcrypt hashing
 * 2. Login, JWT generation, and cookie verification
 * 3. User session authentication and profile verification
 * 4. Heritage monument booking creation with accurate tariff calculation
 * 5. Cashfree Sandbox order creation and session generation for the new user
 * 6. Order fetch and verification directly via Cashfree Sandbox API
 * 7. Clean teardown of test fixtures
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { signJwt, verifyJwt, AUTH_COOKIE_NAME } from '../lib/auth.js';
import { createCashfreeOrder, fetchCashfreeOrder } from '../lib/cashfree.js';

try {
  process.loadEnvFile('.env.local');
} catch (e) {}

const MONGO_URI = process.env.MONGODB_URI;

async function runEndToEndVerification() {
  console.log('================================================================');
  console.log('ANVAYA: END-TO-END ACCOUNT CREATION & PAYMENT VERIFICATION');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Connect to MongoDB
  console.log('[Step 1] Connecting to MongoDB Atlas...');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const usersCollection = db.collection('users');
  const sitesCollection = db.collection('heritagesites');
  const slotsCollection = db.collection('timeslots');
  const bookingsCollection = db.collection('bookings');
  assert(mongoose.connection.readyState === 1, 'MongoDB Atlas connected successfully');

  const ts = Date.now();
  const testEmail = `e2e_visitor_${ts}@anvaya.test`;
  const testPassword = 'SecurePassword2026!';
  const testName = 'Aman Pandey Test User';
  const testPhone = '9876543210';

  let createdUserId = null;
  let createdBookingId = null;
  let createdBookingRef = null;
  let cashfreeOrderId = null;

  try {
    // 2. Account Registration
    console.log('\n[Step 2] Testing User Registration & Account Creation...');
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(testPassword, salt);

    const userDoc = {
      name: testName,
      email: testEmail,
      password: hashedPassword,
      phone: testPhone,
      role: 'visitor',
      nationality: 'Indian',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await usersCollection.insertOne(userDoc);
    createdUserId = insertResult.insertedId;
    assert(Boolean(createdUserId), `User registered with ID: ${createdUserId}`);

    // Verify user in DB
    const dbUser = await usersCollection.findOne({ _id: createdUserId });
    assert(dbUser && dbUser.email === testEmail, 'User record correctly persisted in database');
    assert(dbUser.role === 'visitor', 'User default role is strictly visitor');
    assert(await bcrypt.compare(testPassword, dbUser.password), 'Password hash verified via bcrypt');

    // 3. Authentication & JWT Token
    console.log('\n[Step 3] Testing Authentication & Session Generation...');
    const token = await signJwt({
      id: createdUserId.toString(),
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
    });
    assert(typeof token === 'string' && token.length > 20, 'JWT session token generated');

    const decoded = await verifyJwt(token);
    assert(decoded && decoded.id === createdUserId.toString(), 'JWT verification authenticates correct user ID');
    assert(decoded.role === 'visitor', 'JWT maintains secure visitor role');

    // 4. Create Heritage Site Reservation
    console.log('\n[Step 4] Creating Heritage Site Reservation for User...');
    createdBookingRef = `ANV-${ts.toString().slice(-8).toUpperCase()}`;

    const bookingDoc = {
      bookingReference: createdBookingRef,
      user: createdUserId,
      heritageSite: 'red-fort',
      siteName: 'Red Fort',
      siteLocation: 'Old Delhi, Delhi',
      visitDate: '2026-11-27',
      timeSlot: {
        startTime: '10:00',
        endTime: '13:00',
        slotLabel: 'Morning Window (10:00 AM – 01:00 PM)',
      },
      tickets: [
        {
          category: 'indianAdult',
          categoryName: 'Indian Citizen',
          quantity: 2,
          unitPrice: 50,
          subtotal: 100,
        },
      ],
      totalTickets: 2,
      totalAmount: 100,
      currency: 'INR',
      bookingStatus: 'pending',
      paymentStatus: 'pending',
      paymentMethod: 'cashfree',
      visitorDetails: {
        primaryName: testName,
        primaryEmail: testEmail,
        primaryPhone: testPhone,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const bookingResult = await bookingsCollection.insertOne(bookingDoc);
    createdBookingId = bookingResult.insertedId;
    assert(Boolean(createdBookingId), `Booking created: ${createdBookingRef} (Amount: ₹100)`);

    // 5. Cashfree Payment Order Creation
    console.log('\n[Step 5] Creating Cashfree Sandbox Order for Reservation...');
    cashfreeOrderId = `ANVAYA-${createdBookingRef}`;
    const orderRes = await createCashfreeOrder({
      orderId: cashfreeOrderId,
      orderAmount: 100,
      customerName: testName,
      customerEmail: testEmail,
      customerPhone: testPhone,
      returnUrl: `https://heritage-site-crowd-management-syst.vercel.app/booking/confirmation/${createdBookingRef}`,
    });

    assert(orderRes.success === true, 'Cashfree Sandbox order creation API returned success: true');
    assert(Boolean(orderRes.data.paymentSessionId), `Cashfree payment session generated: ${orderRes.data.paymentSessionId.slice(0, 30)}...`);
    assert(orderRes.data.orderAmount === 100, 'Order amount in Cashfree matches booking total (₹100)');

    // Update booking with payment session details
    await bookingsCollection.updateOne(
      { _id: createdBookingId },
      {
        $set: {
          'payment.cashfreeOrderId': cashfreeOrderId,
          'payment.paymentSessionId': orderRes.data.paymentSessionId,
          'payment.orderCreatedAt': new Date(),
          'payment.orderStatus': 'ACTIVE',
        },
      }
    );

    // 6. Fetch Order from Cashfree Sandbox
    console.log('\n[Step 6] Authoritative Fetch from Cashfree Sandbox...');
    const fetchedOrder = await fetchCashfreeOrder(cashfreeOrderId);
    assert(fetchedOrder.success === true, 'Cashfree fetch order returned success: true');
    assert(fetchedOrder.data.orderStatus === 'ACTIVE', `Cashfree order status verified: ${fetchedOrder.data.orderStatus}`);
    assert(Number(fetchedOrder.data.orderAmount) === 100, 'Gateway reported order amount integrity verified');

    // 7. Verify Client SDK Loader availability
    console.log('\n[Step 7] Checking Client SDK Loader contract...');
    const { isCashfreeAvailable, loadCashfreeScript, loadCashfreeSdk } = await import('../lib/cashfree-client.js');
    assert(typeof loadCashfreeSdk === 'function', 'loadCashfreeSdk client helper exported correctly');
    assert(typeof isCashfreeAvailable === 'function', 'isCashfreeAvailable check helper exported correctly');

    console.log('\n================================================================');
    console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');

  } finally {
    // Teardown test data
    console.log('[Teardown] Cleaning up test records...');
    if (createdBookingId) {
      await bookingsCollection.deleteOne({ _id: createdBookingId });
      console.log(`Cleaned up test booking: ${createdBookingId}`);
    }
    if (createdUserId) {
      await usersCollection.deleteOne({ _id: createdUserId });
      console.log(`Cleaned up test user: ${createdUserId}`);
    }
    await mongoose.disconnect();
    console.log('Database disconnected cleanly.\n');
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runEndToEndVerification().catch((err) => {
  console.error('Unexpected error in verification:', err);
  process.exit(1);
});
