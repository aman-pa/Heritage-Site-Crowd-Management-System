import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import EmailLog from '../models/EmailLog.js';
import { connectToDatabase } from './mongodb.js';

let cachedResendClient = null;
let cachedApiKey = null;
let cachedGmailTransporter = null;
let cachedGmailAuthKey = null;

function getGmailCredentials() {
  const user = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
  const pass = (process.env.GMAIL_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  if (!user || !pass) return null;
  return { user, pass };
}

export function getGmailTransporter() {
  if (typeof window !== 'undefined') {
    throw new Error('Nodemailer SMTP must never be initialized in client/browser code.');
  }
  const creds = getGmailCredentials();
  if (!creds) return null;
  const authKey = `${creds.user}:${creds.pass}`;
  if (!cachedGmailTransporter || cachedGmailAuthKey !== authKey) {
    cachedGmailTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: creds.user,
        pass: creds.pass,
      },
    });
    cachedGmailAuthKey = authKey;
  }
  return { transporter: cachedGmailTransporter, user: creds.user };
}

const RESERVED_TEST_DOMAIN_REGEX = /(@|\.)(test|local|invalid)$|@example\.(com|org|net)$/i;
const SYNTHETIC_AUDIT_PREFIX_REGEX =
  /^(admin-audit-|staff-audit-|visitor-audit-|img-admin-|img-visitor-|img-staff-|audit-visitor-|cf-visitor-|mod-admin-|mod-staff-|mod-visitor-|admin\d+-)/i;
const SYNTHETIC_FIXTURE_EMAILS = new Set([
  'arjun.kapoor@virasat.gov.in',
  'ananya.sen@virasat.gov.in',
  'vikram.aditya@virasat.gov.in',
  'priya.mehta@virasat.gov.in',
  'rohit.verma@virasat.gov.in',
  'siddharth@virasat.gov.in',
  'sneha@virasat.gov.in',
]);
const EMAIL_ADDRESS_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const RESEND_TEST_SINKS = new Set([
  'delivered@resend.dev',
  'bounced@resend.dev',
  'complained@resend.dev',
]);

function redactSecrets(text) {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/\bre_[A-Za-z0-9_]{8,}\b/g, '[REDACTED_KEY]');
}

/**
 * Normalize an EMAIL_FROM string (strips surrounding quotes and converts Markdown mailto links).
 * Does not fabricate a default sender when rawFrom is empty.
 *
 * @param {string} rawFrom
 * @returns {string}
 */
export function normalizeSenderAddress(rawFrom) {
  if (!rawFrom || typeof rawFrom !== 'string') {
    return '';
  }

  let cleaned = rawFrom.trim().replace(/^["']|["']$/g, '').trim();

  // Convert Markdown link format e.g. `ANVAYA [addr](mailto:addr)` -> `ANVAYA <addr>`
  const mdMatch = cleaned.match(/^(.*?)\[([^\]]+@[^\]]+)\]\(mailto:([^)]+)\)\s*$/i);
  if (mdMatch) {
    const displayName = mdMatch[1].trim() || 'ANVAYA';
    const address = (mdMatch[3] || mdMatch[2]).trim();
    cleaned = `${displayName} <${address}>`;
  }

  return cleaned;
}

/**
 * Parse and validate EMAIL_FROM strictly.
 * Returns a structured configuration error when missing or invalid instead of silently pretending success.
 *
 * @param {string} [rawFrom]
 * @returns {{ valid: boolean, sender: string|null, address: string|null, domain: string|null, isTestingSender: boolean, errorCode: string|null, error: string|null }}
 */
export function parseAndValidateSenderAddress(rawFrom) {
  if (rawFrom === undefined) {
    const gmailCreds = getGmailCredentials();
    if (gmailCreds) {
      const addr = gmailCreds.user.toLowerCase();
      return {
        valid: true,
        sender: `ANVAYA <${addr}>`,
        address: addr,
        domain: addr.split('@')[1] || 'gmail.com',
        isTestingSender: false,
        errorCode: null,
        error: null,
      };
    }
    rawFrom = process.env.EMAIL_FROM;
  }

  const normalized = normalizeSenderAddress(rawFrom);
  if (!normalized) {
    return {
      valid: false,
      sender: null,
      address: null,
      domain: null,
      isTestingSender: false,
      errorCode: 'MISSING_EMAIL_FROM',
      error:
        'Server email configuration error: EMAIL_FROM environment variable is missing. Configure EMAIL_FROM="ANVAYA <onboarding@resend.dev>" in your environment.',
    };
  }

  let emailPart = normalized;
  const bracketMatch = normalized.match(/^[^<>]*<\s*([^<>]+)\s*>$/);
  if (bracketMatch) {
    emailPart = bracketMatch[1].trim();
  } else if (normalized.includes('<') || normalized.includes('>')) {
    return {
      valid: false,
      sender: null,
      address: null,
      domain: null,
      isTestingSender: false,
      errorCode: 'INVALID_EMAIL_FROM',
      error:
        'Server email configuration error: EMAIL_FROM has malformed angle brackets. Expected format: "ANVAYA <onboarding@resend.dev>".',
    };
  }

  const normalizedEmail = emailPart.toLowerCase();
  if (!EMAIL_ADDRESS_REGEX.test(normalizedEmail)) {
    return {
      valid: false,
      sender: null,
      address: null,
      domain: null,
      isTestingSender: false,
      errorCode: 'INVALID_EMAIL_FROM',
      error:
        'Server email configuration error: EMAIL_FROM does not contain a valid sender email address.',
    };
  }

  const domain = normalizedEmail.split('@')[1] || '';
  const isTestingSender = domain === 'resend.dev' || domain.endsWith('.resend.dev');

  return {
    valid: true,
    sender: normalized,
    address: normalizedEmail,
    domain,
    isTestingSender,
    errorCode: null,
    error: null,
  };
}

/**
 * Determine whether an address uses a reserved synthetic/disposable domain
 * so local audit runs skip external API calls cleanly.
 *
 * @param {string} email
 * @returns {boolean}
 */
export function isSimulatedTestEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (isResendTestSink(trimmed)) return false;
  return (
    RESERVED_TEST_DOMAIN_REGEX.test(trimmed) ||
    SYNTHETIC_AUDIT_PREFIX_REGEX.test(trimmed) ||
    SYNTHETIC_FIXTURE_EMAILS.has(trimmed)
  );
}

/**
 * Check whether recipient is one of Resend's official simulated test sink addresses.
 *
 * @param {string} email
 * @returns {boolean}
 */
export function isResendTestSink(email) {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  if (RESEND_TEST_SINKS.has(normalized)) return true;
  return /^(delivered|bounced|complained)\+[^@]+@resend\.dev$/i.test(normalized);
}

/**
 * Check if a URL points to a loopback/localhost origin.
 *
 * @param {string} urlStr
 * @returns {boolean}
 */
export function isLocalhostUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return true;
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1' ||
      parsed.hostname.endsWith('.local')
    );
  } catch {
    return true;
  }
}

/**
 * Resolve the public frontend base URL for email links.
 * Prioritizes APP_URL cleanly and blocks localhost in production.
 *
 * @param {Request} [request]
 * @returns {string}
 */
export function resolveFrontendBaseUrl(request = null) {
  const isProd = process.env.NODE_ENV === 'production';
  const allowLocalInProd = process.env.ALLOW_LOCALHOST_EMAIL_URLS === 'true';

  const envCandidates = [
    process.env.APP_URL,
    process.env.FRONTEND_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ].filter(Boolean);

  for (const candidate of envCandidates) {
    const trimmed = candidate.trim().replace(/\/+$/, '');
    if (!trimmed) continue;
    if (isProd && !allowLocalInProd && isLocalhostUrl(trimmed)) {
      continue;
    }
    return trimmed;
  }

  if (request && typeof request.headers?.get === 'function') {
    const forwardedHost = request.headers.get('x-forwarded-host');
    const host = forwardedHost || request.headers.get('host');
    if (host) {
      const proto =
        request.headers.get('x-forwarded-proto') ||
        (host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https');
      const origin = `${proto}://${host}`.replace(/\/+$/, '');
      if (!isProd || allowLocalInProd || !isLocalhostUrl(origin)) {
        return origin;
      }
    }
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelHost) {
    const cleanHost = vercelHost.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `https://${cleanHost}`;
  }

  return isProd
    ? 'https://heritage-site-crowd-management-syst.vercel.app'
    : 'http://localhost:3000';
}

/**
 * Return allowed testing-mode recipients when explicitly configured or observed from Resend.
 */
export function getAllowedTestingRecipients() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const explicit = [
    process.env.RESEND_VERIFIED_EMAIL,
    process.env.RESEND_TEST_EMAIL,
  ]
    .filter(Boolean)
    .flatMap((val) => val.split(','))
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (
    global.__anvayaResendVerifiedOwnerEmail &&
    (!global.__anvayaResendVerifiedOwnerApiKey || global.__anvayaResendVerifiedOwnerApiKey === apiKey)
  ) {
    explicit.push(global.__anvayaResendVerifiedOwnerEmail);
  }

  return Array.from(new Set(explicit));
}

/**
 * Sanitized testing-mode message safe for public unauthenticated endpoints
 * (never reveals the Resend account owner's private email address).
 */
export function getPublicTestingRestrictionMessage() {
  return 'Resend testing mode (onboarding@resend.dev) restricts inbox delivery to the verified Resend account email address until a custom domain is verified. Please use the verified account email address.';
}

/**
 * Lazily initialize the official Resend client on the backend using environment configuration.
 * Throws if invoked in a browser context.
 *
 * @returns {Resend|null}
 */
export function getResendClient() {
  if (typeof window !== 'undefined') {
    throw new Error('Resend SDK must never be initialized in client/browser code.');
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === 're_your_resend_api_key_placeholder' ||
    apiKey === 'YOUR_NEW_RESEND_API_KEY'
  ) {
    return null;
  }

  if (!cachedResendClient || cachedApiKey !== apiKey) {
    cachedResendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return cachedResendClient;
}

/**
 * Return non-sensitive configuration metadata for Admin Portal & UI notices.
 * Never exposes API keys or secrets.
 */
export function getEmailServiceStatus() {
  const gmailCreds = getGmailCredentials();
  if (gmailCreds) {
    const addr = gmailCreds.user.toLowerCase();
    return {
      provider: 'Gmail SMTP',
      hasApiKey: true,
      senderValid: true,
      sender: `ANVAYA <${addr}>`,
      senderAddress: addr,
      senderError: null,
      testingMode: false,
      appUrl: resolveFrontendBaseUrl(null),
      testingRestrictionNote: null,
    };
  }

  const senderCheck = parseAndValidateSenderAddress(process.env.EMAIL_FROM);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const hasApiKey = Boolean(
    apiKey &&
      apiKey !== 're_your_resend_api_key_placeholder' &&
      apiKey !== 'YOUR_NEW_RESEND_API_KEY'
  );

  return {
    provider: 'Resend',
    hasApiKey,
    senderValid: senderCheck.valid,
    sender: senderCheck.sender,
    senderAddress: senderCheck.address,
    senderError: senderCheck.error,
    testingMode: senderCheck.valid ? senderCheck.isTestingSender : process.env.EMAIL_TESTING_MODE === 'true',
    appUrl: resolveFrontendBaseUrl(null),
    testingRestrictionNote:
      senderCheck.isTestingSender
        ? 'Resend Testing Mode active (onboarding@resend.dev). Without a custom verified domain, emails can only be delivered to your verified Resend account email address or official @resend.dev test addresses.'
        : null,
  };
}

/**
 * Persist an EmailLog record safely without crashing callers if DB is unavailable.
 */
async function persistEmailLog(entry) {
  try {
    await connectToDatabase();
    const doc = await EmailLog.create(entry);
    return doc._id.toString();
  } catch (err) {
    console.warn('[EmailService] Failed to persist EmailLog:', redactSecrets(err.message));
    return null;
  }
}

/**
 * Update an existing EmailLog record safely.
 */
async function updateEmailLog(logId, updates) {
  if (!logId) return;
  try {
    await EmailLog.findByIdAndUpdate(logId, { $set: updates });
  } catch (err) {
    console.warn('[EmailService] Failed to update EmailLog:', redactSecrets(err.message));
  }
}

/**
 * Centralized Resend transactional email dispatcher with strict configuration checks,
 * testing-mode guardrails, and MongoDB EmailLog tracking.
 *
 * @param {Object} params
 * @returns {Promise<{ success: boolean, status: string, emailId: string|null, logId: string|null, error: string|null, errorCode: string|null, testingMode: boolean }>}
 */
export async function sendTransactionalEmail({
  type,
  to,
  subject,
  html,
  text = '',
  attachments = [],
  from,
  userId = null,
  bookingId = null,
  bookingReference = null,
  metadata = {},
  resendClient = null,
  forceLiveSend = false,
  existingLogId = null,
}) {
  const recipient = typeof to === 'string' ? to.trim().toLowerCase() : '';
  const gmailInfo = !resendClient ? getGmailTransporter() : null;
  const senderCheck =
    gmailInfo && from === undefined
      ? parseAndValidateSenderAddress(undefined)
      : parseAndValidateSenderAddress(from !== undefined ? from : process.env.EMAIL_FROM);
  const testingMode = gmailInfo
    ? false
    : senderCheck.valid
      ? senderCheck.isTestingSender
      : process.env.EMAIL_TESTING_MODE === 'true';

  if (!recipient || !EMAIL_ADDRESS_REGEX.test(recipient)) {
    return {
      success: false,
      status: 'failed',
      emailId: null,
      logId: existingLogId,
      error: 'A valid recipient email address is required.',
      errorCode: 'INVALID_RECIPIENT',
      testingMode,
    };
  }

  let logId = existingLogId;
  if (!logId) {
    logId = await persistEmailLog({
      type,
      recipient,
      subject,
      from: senderCheck.sender || 'UNCONFIGURED',
      status: 'pending',
      user: userId || null,
      booking: bookingId || null,
      bookingReference: bookingReference || null,
      metadata: { ...metadata, testingMode },
    });
  } else {
    await updateEmailLog(logId, {
      from: senderCheck.sender || 'UNCONFIGURED',
      status: 'pending',
      errorCode: null,
      errorMessage: null,
      lastRetryAt: new Date(),
    });
  }

  // Strict EMAIL_FROM validation — never silently fake success when unconfigured/invalid
  if (!senderCheck.valid) {
    console.error(`[EmailService] ${senderCheck.error} (${type} -> ${recipient})`);
    await updateEmailLog(logId, {
      status: 'failed',
      errorCode: senderCheck.errorCode,
      errorMessage: senderCheck.error,
    });
    return {
      success: false,
      status: 'failed',
      emailId: null,
      logId,
      error: senderCheck.error,
      errorCode: senderCheck.errorCode,
      testingMode,
    };
  }

  // Skip external Resend API calls for disposable RFC-2606 .test/.local audit users unless forced
  if (!forceLiveSend && !resendClient && isSimulatedTestEmail(recipient)) {
    const reason = 'Skipped external Resend delivery for simulated test domain recipient.';
    await updateEmailLog(logId, {
      status: 'skipped',
      errorCode: 'TEST_DOMAIN_SKIPPED',
      errorMessage: reason,
    });
    return {
      success: true,
      status: 'skipped',
      emailId: null,
      logId,
      error: null,
      errorCode: 'TEST_DOMAIN_SKIPPED',
      testingMode,
    };
  }

  // Primary live delivery via Gmail SMTP (Nodemailer) when GMAIL_USER & GMAIL_PASS are configured
  if (gmailInfo) {
    try {
      const nodemailerAttachments = Array.isArray(attachments)
        ? attachments.map((att) => ({
            filename: att.filename,
            content: att.content,
            ...(att.contentId ? { cid: att.contentId } : {}),
            ...(att.contentType ? { contentType: att.contentType } : {}),
          }))
        : [];

      const info = await gmailInfo.transporter.sendMail({
        from: `ANVAYA <${gmailInfo.user}>`,
        to: recipient,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(nodemailerAttachments.length > 0 ? { attachments: nodemailerAttachments } : {}),
      });

      const emailId = info?.messageId || `smtp-${Date.now()}`;
      await updateEmailLog(logId, {
        status: 'sent',
        resendId: emailId,
        errorCode: null,
        errorMessage: null,
      });

      console.log(`[EmailService] Sent [${type}] via Gmail SMTP to ${recipient} (Message ID: ${emailId})`);
      return {
        success: true,
        status: 'sent',
        emailId,
        logId,
        error: null,
        errorCode: null,
        testingMode: false,
      };
    } catch (smtpErr) {
      const errorMsg = redactSecrets(
        smtpErr?.message || 'Unexpected error sending email via Gmail SMTP.'
      );
      console.error(`[EmailService] Gmail SMTP failed [${type}] to ${recipient}:`, errorMsg);
      await updateEmailLog(logId, {
        status: 'failed',
        errorCode: smtpErr?.code || 'GMAIL_SMTP_ERROR',
        errorMessage: errorMsg,
      });
      return {
        success: false,
        status: 'failed',
        emailId: null,
        logId,
        error: errorMsg,
        errorCode: smtpErr?.code || 'GMAIL_SMTP_ERROR',
        testingMode: false,
      };
    }
  }

  const client = resendClient || getResendClient();
  if (!client) {
    const errMsg = 'RESEND_API_KEY is missing or set to a placeholder value in environment variables.';
    console.warn(`[EmailService] ${errMsg} (${type} -> ${recipient})`);
    await updateEmailLog(logId, {
      status: 'failed',
      errorCode: 'MISSING_API_KEY',
      errorMessage: errMsg,
    });
    return {
      success: false,
      status: 'failed',
      emailId: null,
      logId,
      error: errMsg,
      errorCode: 'MISSING_API_KEY',
      testingMode,
    };
  }

  // Development / Resend Testing Mode Guardrail:
  // If using onboarding@resend.dev and an allowed verified email is known, block arbitrary external recipients locally
  // without ever silently replacing the real recipient.
  if (
    !resendClient &&
    !forceLiveSend &&
    senderCheck.isTestingSender &&
    !isResendTestSink(recipient)
  ) {
    const allowedTestingRecipients = getAllowedTestingRecipients();
    if (
      allowedTestingRecipients.length > 0 &&
      !allowedTestingRecipients.includes(recipient)
    ) {
      const restrictedMsg = `Resend testing mode (${senderCheck.address}) permits delivery only to the verified Resend account email address. Recipient "${recipient}" cannot receive emails until a custom domain is verified in Resend.`;
      console.warn(`[EmailService] Blocked unverified external recipient [${type}] -> ${recipient}`);
      await updateEmailLog(logId, {
        status: 'failed',
        errorCode: 'TESTING_MODE_RECIPIENT_RESTRICTED',
        errorMessage: restrictedMsg,
      });
      return {
        success: false,
        status: 'failed',
        emailId: null,
        logId,
        error: restrictedMsg,
        errorCode: 'TESTING_MODE_RECIPIENT_RESTRICTED',
        testingMode: true,
      };
    }
  }

  try {
    const payload = {
      from: senderCheck.sender,
      to: [recipient],
      subject,
      html,
      ...(text ? { text } : {}),
      ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {}),
    };

    const { data, error } = await client.emails.send(payload);

    if (error) {
      const rawErrorMsg = redactSecrets(
        error.message || 'Resend rejected the email delivery request.'
      );
      const isTestingRestriction =
        senderCheck.isTestingSender &&
        /own email address|testing emails|verify a domain/i.test(rawErrorMsg);

      // Extract Resend-reported verified owner email for local pre-filtering on subsequent calls (never rewrites recipient)
      if (isTestingRestriction) {
        const ownerMatch = rawErrorMsg.match(/own email address\s*\(([^)\s]+@[^)\s]+)\)/i);
        if (ownerMatch?.[1]) {
          global.__anvayaResendVerifiedOwnerEmail = ownerMatch[1].trim().toLowerCase();
          global.__anvayaResendVerifiedOwnerApiKey = process.env.RESEND_API_KEY?.trim() || '';
        }
      }

      const errorCode = isTestingRestriction
        ? 'TESTING_MODE_RECIPIENT_RESTRICTED'
        : error.name || 'RESEND_API_ERROR';

      const friendlyErrorMsg = isTestingRestriction
        ? `Resend testing mode (${senderCheck.address}) restricts delivery to your verified Resend account email only. "${recipient}" was rejected: ${rawErrorMsg}`
        : rawErrorMsg;

      console.error(
        `[EmailService] Delivery failed [${type}] to ${recipient} (${errorCode}): ${friendlyErrorMsg}`
      );

      await updateEmailLog(logId, {
        status: 'failed',
        errorCode,
        errorMessage: friendlyErrorMsg,
      });

      return {
        success: false,
        status: 'failed',
        emailId: null,
        logId,
        error: friendlyErrorMsg,
        errorCode,
        testingMode,
      };
    }

    const emailId = data?.id || null;
    if (!emailId) {
      const missingIdMsg = 'Resend API returned without a confirmed message ID.';
      await updateEmailLog(logId, {
        status: 'failed',
        errorCode: 'UNCONFIRMED_DELIVERY',
        errorMessage: missingIdMsg,
      });
      return {
        success: false,
        status: 'failed',
        emailId: null,
        logId,
        error: missingIdMsg,
        errorCode: 'UNCONFIRMED_DELIVERY',
        testingMode,
      };
    }

    await updateEmailLog(logId, {
      status: 'sent',
      resendId: emailId,
      errorCode: null,
      errorMessage: null,
    });

    console.log(`[EmailService] Sent [${type}] to ${recipient} (Resend ID: ${emailId})`);
    return {
      success: true,
      status: 'sent',
      emailId,
      logId,
      error: null,
      errorCode: null,
      testingMode,
    };
  } catch (err) {
    const errorMsg = redactSecrets(
      err?.message || 'Unexpected exception communicating with Resend API.'
    );
    console.error(`[EmailService] Exception sending [${type}] to ${recipient}:`, errorMsg);
    await updateEmailLog(logId, {
      status: 'failed',
      errorCode: 'NETWORK_OR_SDK_ERROR',
      errorMessage: errorMsg,
    });
    return {
      success: false,
      status: 'failed',
      emailId: null,
      logId,
      error: errorMsg,
      errorCode: 'NETWORK_OR_SDK_ERROR',
      testingMode,
    };
  }
}
