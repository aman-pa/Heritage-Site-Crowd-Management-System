import { Resend } from 'resend';
import EmailLog from '../models/EmailLog.js';
import { connectToDatabase } from './mongodb.js';

let cachedResendClient = null;
let cachedApiKey = null;

const RESERVED_TEST_DOMAIN_REGEX = /(@|\.)(test|local|invalid)$|@example\.(com|org|net)$/i;
const SYNTHETIC_AUDIT_PREFIX_REGEX = /^(admin-audit-|staff-audit-|visitor-audit-|img-admin-|img-visitor-|img-staff-|audit-visitor-|cf-visitor-)/i;

/**
 * Normalize EMAIL_FROM environment value to a clean RFC-5322 sender address.
 * Handles accidental surrounding quotes or Markdown mailto links cleanly.
 *
 * @param {string} rawFrom
 * @returns {string}
 */
export function normalizeSenderAddress(rawFrom) {
  if (!rawFrom || typeof rawFrom !== 'string') {
    return 'ANVAYA <onboarding@resend.dev>';
  }

  let cleaned = rawFrom.trim().replace(/^["']|["']$/g, '').trim();

  // Convert Markdown link format e.g. `ANVAYA [noreply@host](mailto:noreply@host)` -> `ANVAYA <noreply@host>`
  const mdMatch = cleaned.match(/^(.*?)\[([^\]]+@[^\]]+)\]\(mailto:([^)]+)\)\s*$/i);
  if (mdMatch) {
    const displayName = mdMatch[1].trim() || 'ANVAYA';
    const address = (mdMatch[3] || mdMatch[2]).trim();
    cleaned = `${displayName} <${address}>`;
  }

  return cleaned || 'ANVAYA <onboarding@resend.dev>';
}

/**
 * Determine whether an address uses a reserved disposable/test domain (RFC 2606)
 * so local automated audit suites do not hit live Resend quotas unintentionally.
 *
 * @param {string} email
 * @returns {boolean}
 */
export function isSimulatedTestEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  return RESERVED_TEST_DOMAIN_REGEX.test(trimmed) || SYNTHETIC_AUDIT_PREFIX_REGEX.test(trimmed);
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
 * In production, strictly avoids localhost URLs so password-reset and pass links are always valid.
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
 * Lazily initialize the official Resend client using environment configuration.
 *
 * @returns {Resend|null}
 */
export function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey === 're_your_resend_api_key_placeholder') {
    return null;
  }

  if (!cachedResendClient || cachedApiKey !== apiKey) {
    cachedResendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return cachedResendClient;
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
    console.warn('[EmailService] Failed to persist EmailLog:', err.message);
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
    console.warn('[EmailService] Failed to update EmailLog:', err.message);
  }
}

/**
 * Centralized Resend transactional email dispatcher with delivery status tracking.
 * Never exposes API keys or secrets in logs or return values.
 *
 * @param {Object} params
 * @param {'password_reset'|'booking_confirmation'|'payment_receipt'} params.type
 * @param {string} params.to
 * @param {string} params.subject
 * @param {string} params.html
 * @param {string} [params.text]
 * @param {Array} [params.attachments]
 * @param {string} [params.from]
 * @param {string} [params.userId]
 * @param {string} [params.bookingId]
 * @param {string} [params.bookingReference]
 * @param {Object} [params.metadata]
 * @param {Object} [params.resendClient] - Optional dependency injection for unit testing
 * @param {boolean} [params.forceLiveSend=false]
 * @returns {Promise<{ success: boolean, status: string, emailId: string|null, logId: string|null, error: string|null, errorCode: string|null }>}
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
}) {
  const recipient = typeof to === 'string' ? to.trim().toLowerCase() : '';
  const sender = normalizeSenderAddress(from || process.env.EMAIL_FROM);

  if (!recipient) {
    return {
      success: false,
      status: 'failed',
      emailId: null,
      logId: null,
      error: 'Recipient email address is required.',
      errorCode: 'MISSING_RECIPIENT',
    };
  }

  const logId = await persistEmailLog({
    type,
    recipient,
    subject,
    from: sender,
    status: 'pending',
    user: userId || null,
    booking: bookingId || null,
    bookingReference: bookingReference || null,
    metadata,
  });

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
    };
  }

  const client = resendClient || getResendClient();
  if (!client) {
    const errMsg = 'RESEND_API_KEY is not configured in environment variables.';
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
    };
  }

  try {
    const payload = {
      from: sender,
      to: [recipient],
      subject,
      html,
      ...(text ? { text } : {}),
      ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {}),
    };

    const { data, error } = await client.emails.send(payload);

    if (error) {
      const errorMsg = error.message || 'Resend rejected the email delivery request.';
      const errorCode = error.name || 'RESEND_API_ERROR';
      console.error(
        `[EmailService] Delivery failed [${type}] to ${recipient} (${errorCode}): ${errorMsg}`
      );
      if (/domain|verify|testing emails/i.test(errorMsg)) {
        console.warn(
          '[EmailService] Domain verification hint: Ensure your sending domain is verified in Resend with SPF & DKIM DNS records (see docs/RESEND_EMAIL_SETUP.md).'
        );
      }
      await updateEmailLog(logId, {
        status: 'failed',
        errorCode,
        errorMessage: errorMsg,
      });
      return {
        success: false,
        status: 'failed',
        emailId: null,
        logId,
        error: errorMsg,
        errorCode,
      };
    }

    const emailId = data?.id || null;
    await updateEmailLog(logId, {
      status: 'sent',
      resendId: emailId,
      errorCode: null,
      errorMessage: null,
    });

    console.log(`[EmailService] Sent [${type}] to ${recipient} (Resend ID: ${emailId || 'ok'})`);
    return {
      success: true,
      status: 'sent',
      emailId,
      logId,
      error: null,
      errorCode: null,
    };
  } catch (err) {
    const errorMsg = err?.message || 'Unexpected exception communicating with Resend API.';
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
    };
  }
}
