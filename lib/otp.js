import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import connectToDatabase from './mongodb.js';
import User from '../models/User.js';
import OtpVerification from '../models/OtpVerification.js';
import { checkRateLimit, getClientIp } from './rateLimit.js';
import {
  getAllowedTestingRecipients,
  getEmailServiceStatus,
  getPublicTestingRestrictionMessage,
  isResendTestSink,
  isSimulatedTestEmail,
  parseAndValidateSenderAddress,
  resolveFrontendBaseUrl,
  sendTransactionalEmail,
} from './email.js';
import {
  buildPasswordChangedEmail,
  buildPasswordResetOtpEmail,
} from './emailTemplates.js';

export const OTP_PURPOSE_PASSWORD_RESET = 'PASSWORD_RESET';
export const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 5;
export const OTP_TTL_MS = OTP_TTL_MINUTES * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const RESET_AUTH_TTL_MINUTES = 10;
export const RESET_AUTH_TTL_MS = RESET_AUTH_TTL_MINUTES * 60 * 1000;
export const OTP_RESEND_COOLDOWN_SECONDS = 30;

const GENERIC_OTP_SENT_MESSAGE =
  'If an active account exists with that email address, a 6-digit verification code has been sent.';
const GENERIC_OTP_INVALID_MESSAGE =
  'Invalid or expired verification code. If you have exceeded the maximum attempts, please request a new OTP.';

function getOtpPepper() {
  return (
    process.env.OTP_SECRET ||
    process.env.JWT_SECRET ||
    'heritage_secret_key_jwt_authentication_token_2026_super_secure'
  );
}

/**
 * Generate a cryptographically secure random 6-digit numeric OTP.
 * Never logged or persisted in plaintext.
 *
 * @returns {string}
 */
export function generateSixDigitOtp() {
  return crypto.randomInt(0, 1000000).toString().padStart(OTP_LENGTH, '0');
}

/**
 * Generate a cryptographically random per-OTP salt.
 *
 * @returns {string}
 */
export function generateOtpSalt() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Compute keyed HMAC-SHA256 hash of a 6-digit OTP bound to salt, email, and purpose.
 *
 * @param {string} otp
 * @param {string} salt
 * @param {string} email
 * @param {string} [purpose]
 * @returns {string}
 */
export function hashOtp(otp, salt, email, purpose = OTP_PURPOSE_PASSWORD_RESET) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedOtp = String(otp || '').trim();
  return crypto
    .createHmac('sha256', `${getOtpPepper()}:${salt}`)
    .update(`${normalizedEmail}:${purpose}:${normalizedOtp}`)
    .digest('hex');
}

/**
 * Constant-time verification of a candidate 6-digit OTP against a stored hash.
 *
 * @param {string} candidateOtp
 * @param {string} salt
 * @param {string} email
 * @param {string} expectedHash
 * @param {string} [purpose]
 * @returns {boolean}
 */
export function verifyOtpHash(
  candidateOtp,
  salt,
  email,
  expectedHash,
  purpose = OTP_PURPOSE_PASSWORD_RESET
) {
  if (!candidateOtp || !salt || !email || !expectedHash) return false;
  if (!/^\d{6}$/.test(String(candidateOtp).trim())) return false;
  const candidateHash = hashOtp(candidateOtp, salt, email, purpose);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(String(expectedHash), 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Hash a short-lived single-use reset authorization token with SHA-256.
 *
 * @param {string} rawToken
 * @returns {string}
 */
export function hashResetAuthToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

/**
 * Mark expired OTPs/reset authorizations and delete stale OTP records past cleanupAt.
 *
 * @param {{ userId?: string|null, email?: string|null }} [scope]
 */
export async function cleanupExpiredOtpRecords({ userId = null, email = null } = {}) {
  const now = new Date();
  const filter = {};
  if (userId) filter.user = userId;
  if (email) filter.email = String(email).trim().toLowerCase();

  try {
    await OtpVerification.updateMany(
      {
        ...filter,
        status: 'pending',
        expiresAt: { $lte: now },
      },
      {
        $set: {
          status: 'expired',
          invalidatedAt: now,
        },
      }
    );

    await OtpVerification.updateMany(
      {
        ...filter,
        status: 'verified',
        resetTokenExpiresAt: { $lte: now },
      },
      {
        $set: {
          status: 'expired',
          invalidatedAt: now,
          resetTokenHash: null,
        },
      }
    );

    await OtpVerification.deleteMany({
      ...filter,
      cleanupAt: { $lte: now },
    });
  } catch (err) {
    console.warn('[OTP] Cleanup warning:', err.message);
  }
}

/**
 * Generate and deliver a 6-digit PASSWORD_RESET OTP via Resend.
 * Invalids previous active OTPs, respects Resend testing-mode restrictions,
 * and revokes the OTP if Resend rejects delivery.
 */
export async function issuePasswordResetOtp({
  email,
  request = null,
  resendClient = null,
  forceLiveSend = false,
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const clientIp = getClientIp(request);

  const ipRate = checkRateLimit('otp_request_ip', clientIp, 30, 15 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: ipRate.retryAfterSeconds,
      message: `Too many OTP requests. Please try again in ${Math.ceil(
        ipRate.retryAfterSeconds / 60
      )} minute(s).`,
    };
  }

  const emailRate = checkRateLimit('otp_request_email', normalizedEmail, 5, 15 * 60 * 1000);
  if (!emailRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: emailRate.retryAfterSeconds,
      message: `Too many verification code requests for this email. Please try again in ${Math.ceil(
        emailRate.retryAfterSeconds / 60
      )} minute(s).`,
    };
  }

  const senderCheck = resendClient
    ? parseAndValidateSenderAddress(process.env.EMAIL_FROM)
    : parseAndValidateSenderAddress();
  if (!senderCheck.valid) {
    return {
      ok: false,
      statusCode: 500,
      code: senderCheck.errorCode,
      message: senderCheck.error,
    };
  }

  const emailStatus = getEmailServiceStatus();
  const responseMeta = {
    testingMode: emailStatus.testingMode,
    testingRestrictionNote: emailStatus.testingRestrictionNote,
  };

  // Pre-check Resend testing restriction before querying account existence (prevents enumeration)
  if (
    !resendClient &&
    !forceLiveSend &&
    senderCheck.isTestingSender &&
    !isResendTestSink(normalizedEmail) &&
    !isSimulatedTestEmail(normalizedEmail)
  ) {
    const allowedTestingRecipients = getAllowedTestingRecipients();
    if (
      allowedTestingRecipients.length > 0 &&
      !allowedTestingRecipients.includes(normalizedEmail)
    ) {
      return {
        ok: false,
        statusCode: 422,
        code: 'TESTING_MODE_RECIPIENT_RESTRICTED',
        message: getPublicTestingRestrictionMessage(),
        meta: responseMeta,
      };
    }
  }

  try {
    await connectToDatabase();
  } catch {
    return {
      ok: false,
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Authentication service is temporarily unavailable. Please try again shortly.',
    };
  }

  await cleanupExpiredOtpRecords({ email: normalizedEmail });

  const user = await User.findOne({ email: normalizedEmail }).select(
    '_id name email isActive'
  );

  // Anti-enumeration: identical 200 response if account does not exist or is inactive
  if (!user || user.isActive === false) {
    return {
      ok: true,
      statusCode: 200,
      message: GENERIC_OTP_SENT_MESSAGE,
      data: {
        expiresInSeconds: OTP_TTL_MINUTES * 60,
        resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      },
      meta: responseMeta,
    };
  }

  const now = new Date();

  // Invalidate any previously issued active OTPs or unconsumed reset tokens for this user
  await OtpVerification.updateMany(
    {
      user: user._id,
      purpose: OTP_PURPOSE_PASSWORD_RESET,
      status: { $in: ['pending', 'verified'] },
    },
    {
      $set: {
        status: 'invalidated',
        invalidatedAt: now,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    }
  );

  const otp = generateSixDigitOtp();
  const salt = generateOtpSalt();
  const otpHash = hashOtp(otp, salt, user.email, OTP_PURPOSE_PASSWORD_RESET);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
  const cleanupAt = new Date(now.getTime() + 60 * 60 * 1000);

  const otpDoc = await OtpVerification.create({
    user: user._id,
    email: user.email,
    purpose: OTP_PURPOSE_PASSWORD_RESET,
    otpHash,
    otpSalt: salt,
    expiresAt,
    attemptCount: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    status: 'pending',
    requestIp: clientIp,
    cleanupAt,
  });

  const baseUrl = resolveFrontendBaseUrl(request);
  const { subject, html, text } = buildPasswordResetOtpEmail({
    name: user.name,
    otp,
    expiresInMinutes: OTP_TTL_MINUTES,
    baseUrl,
  });

  const sendRes = await sendTransactionalEmail({
    type: 'password_reset_otp',
    to: user.email,
    subject,
    html,
    text,
    userId: user._id.toString(),
    resendClient,
    forceLiveSend,
    metadata: {
      purpose: OTP_PURPOSE_PASSWORD_RESET,
      expiresAt: expiresAt.toISOString(),
      otpRecordId: otpDoc._id.toString(),
    },
  });

  if (!sendRes.success) {
    // Reject / revoke OTP immediately if Resend could not deliver the email
    await OtpVerification.findByIdAndUpdate(otpDoc._id, {
      $set: {
        status: 'delivery_failed',
        invalidatedAt: new Date(),
        emailLogId: sendRes.logId || null,
      },
    });

    const isRestricted = sendRes.errorCode === 'TESTING_MODE_RECIPIENT_RESTRICTED';
    const isConfigErr =
      sendRes.errorCode === 'MISSING_API_KEY' ||
      sendRes.errorCode === 'MISSING_EMAIL_FROM' ||
      sendRes.errorCode === 'INVALID_EMAIL_FROM';

    return {
      ok: false,
      statusCode: isRestricted ? 422 : isConfigErr ? 500 : 502,
      code: sendRes.errorCode || 'EMAIL_DELIVERY_FAILED',
      message: isRestricted
        ? getPublicTestingRestrictionMessage()
        : sendRes.error || 'Unable to deliver verification code email. Please try again.',
      meta: responseMeta,
    };
  }

  await OtpVerification.findByIdAndUpdate(otpDoc._id, {
    $set: {
      emailLogId: sendRes.logId || null,
    },
  });

  await User.findByIdAndUpdate(user._id, {
    $set: {
      passwordResetRequestedAt: now,
    },
  }).catch(() => {});

  return {
    ok: true,
    statusCode: 200,
    message: GENERIC_OTP_SENT_MESSAGE,
    data: {
      expiresInSeconds: OTP_TTL_MINUTES * 60,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    },
    meta: responseMeta,
  };
}

/**
 * Verify a 6-digit PASSWORD_RESET OTP on the backend atomically.
 * Enforces expiration, attempt limit (max 5), single-use consumption, and anti-enumeration.
 */
export async function verifyPasswordResetOtp({ email, otp, request = null }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedOtp = String(otp || '').trim();
  const clientIp = getClientIp(request);

  const ipRate = checkRateLimit('otp_verify_ip', clientIp, 50, 15 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: ipRate.retryAfterSeconds,
      message: `Too many verification attempts. Please try again in ${Math.ceil(
        ipRate.retryAfterSeconds / 60
      )} minute(s).`,
    };
  }

  const emailRate = checkRateLimit('otp_verify_email', normalizedEmail, 15, 15 * 60 * 1000);
  if (!emailRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: emailRate.retryAfterSeconds,
      message: `Too many verification attempts for this email. Please request a new OTP later.`,
    };
  }

  await connectToDatabase();
  await cleanupExpiredOtpRecords({ email: normalizedEmail });

  const user = await User.findOne({ email: normalizedEmail }).select(
    '_id email isActive'
  );
  if (!user || user.isActive === false) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_OTP',
      message: GENERIC_OTP_INVALID_MESSAGE,
    };
  }

  const now = new Date();
  const otpDoc = await OtpVerification.findOne({
    user: user._id,
    email: user.email,
    purpose: OTP_PURPOSE_PASSWORD_RESET,
    status: 'pending',
    expiresAt: { $gt: now },
  })
    .select('+otpHash +otpSalt')
    .sort({ createdAt: -1 });

  if (!otpDoc) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_OTP',
      message: GENERIC_OTP_INVALID_MESSAGE,
    };
  }

  if (otpDoc.attemptCount >= otpDoc.maxAttempts) {
    await OtpVerification.updateOne(
      { _id: otpDoc._id, status: 'pending' },
      { $set: { status: 'locked', invalidatedAt: now } }
    );
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_OTP',
      message: GENERIC_OTP_INVALID_MESSAGE,
    };
  }

  const isMatch = verifyOtpHash(
    normalizedOtp,
    otpDoc.otpSalt,
    user.email,
    otpDoc.otpHash,
    OTP_PURPOSE_PASSWORD_RESET
  );

  if (!isMatch) {
    const incremented = await OtpVerification.findOneAndUpdate(
      { _id: otpDoc._id, status: 'pending' },
      { $inc: { attemptCount: 1 } },
      { new: true }
    );

    if (incremented && incremented.attemptCount >= incremented.maxAttempts) {
      await OtpVerification.updateOne(
        { _id: otpDoc._id, status: 'pending' },
        { $set: { status: 'locked', invalidatedAt: new Date() } }
      );
    }

    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_OTP',
      message: GENERIC_OTP_INVALID_MESSAGE,
    };
  }

  // Generate short-lived, single-use password-reset authorization token
  const rawAuthToken = crypto.randomBytes(32).toString('hex');
  const authTokenHash = hashResetAuthToken(rawAuthToken);
  const authExpiresAt = new Date(now.getTime() + RESET_AUTH_TTL_MS);

  // Atomically consume the OTP so concurrent requests cannot reuse it
  const consumed = await OtpVerification.findOneAndUpdate(
    {
      _id: otpDoc._id,
      user: user._id,
      purpose: OTP_PURPOSE_PASSWORD_RESET,
      status: 'pending',
      attemptCount: { $lt: otpDoc.maxAttempts },
      expiresAt: { $gt: now },
      otpHash: otpDoc.otpHash,
    },
    {
      $set: {
        status: 'verified',
        verifiedAt: now,
        usedAt: now,
        resetTokenHash: authTokenHash,
        resetTokenExpiresAt: authExpiresAt,
        resetTokenUsedAt: null,
        cleanupAt: new Date(authExpiresAt.getTime() + 60 * 60 * 1000),
      },
    },
    { new: true }
  );

  if (!consumed) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_OTP',
      message: GENERIC_OTP_INVALID_MESSAGE,
    };
  }

  return {
    ok: true,
    statusCode: 200,
    message: 'Email verified successfully. Please create your new password.',
    data: {
      resetAuthorizationToken: rawAuthToken,
      expiresInSeconds: RESET_AUTH_TTL_MINUTES * 60,
    },
  };
}

/**
 * Complete password reset using a short-lived, single-use authorization token
 * issued exclusively by successful OTP verification.
 */
export async function completePasswordResetWithAuthToken({
  resetAuthorizationToken,
  newPassword,
  request = null,
}) {
  await connectToDatabase();
  await cleanupExpiredOtpRecords();

  const authTokenHash = hashResetAuthToken(resetAuthorizationToken);
  const now = new Date();

  const consumedAuth = await OtpVerification.findOneAndUpdate(
    {
      resetTokenHash: authTokenHash,
      purpose: OTP_PURPOSE_PASSWORD_RESET,
      status: 'verified',
      resetTokenUsedAt: null,
      resetTokenExpiresAt: { $gt: now },
    },
    {
      $set: {
        status: 'completed',
        resetTokenUsedAt: now,
        resetTokenHash: null,
      },
    },
    { new: true }
  );

  if (!consumedAuth) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_OR_EXPIRED_TOKEN',
      message:
        'Password reset authorization is invalid, expired, or already used. Please verify your email with a new OTP.',
    };
  }

  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: consumedAuth.user,
      isActive: { $ne: false },
    },
    {
      $set: {
        password: hashedPassword,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      },
    },
    { new: true }
  );

  if (!updatedUser) {
    return {
      ok: false,
      statusCode: 400,
      code: 'ACCOUNT_UNAVAILABLE',
      message: 'Account not found or inactive.',
    };
  }

  // Send non-blocking Password Changed security notification email
  try {
    const baseUrl = resolveFrontendBaseUrl(request);
    const changedMail = buildPasswordChangedEmail({
      name: updatedUser.name,
      email: updatedUser.email,
      changedAt: new Date(),
      method: 'Email OTP Verification',
      baseUrl,
    });
    await sendTransactionalEmail({
      type: 'password_changed',
      to: updatedUser.email,
      subject: changedMail.subject,
      html: changedMail.html,
      text: changedMail.text,
      userId: updatedUser._id.toString(),
      metadata: { method: 'Email OTP Verification' },
    });
  } catch (mailErr) {
    console.warn('Password changed email warning (reset-password):', mailErr.message);
  }

  return {
    ok: true,
    statusCode: 200,
    message: 'Your ANVAYA account password has been changed successfully.',
  };
}
