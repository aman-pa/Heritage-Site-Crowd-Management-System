# Resend Transactional Email Setup Guide (Testing Sender Mode)

ANVAYA integrates the official [Resend](https://resend.com) Node.js SDK exclusively on the backend (`lib/email.js`) to handle:

1. **Welcome Email** (`POST /api/auth/register`)
2. **Password Reset Email** (`POST /api/auth/forgot-password`)
3. **Password Changed Security Notification** (Reset Password & Account Password Change)
4. **Booking Confirmation Email with Embedded QR Entry Pass** (after backend payment verification)
5. **Payment Receipt Email** (after backend payment verification)
6. **Booking Cancellation Email** (visitor or administrator cancellation)
7. **Refund Processed Notification** (Cashfree gateway settlement / refund webhook confirmation)

All delivery attempts, Resend message IDs, and errors are persisted in MongoDB (`EmailLog`) and on `Booking.notifications` without ever interrupting bookings, payments, cancellations, or authentication if an email cannot be delivered.

---

## 1. Vercel & Local Environment Variables

Configure these environment variables locally in `.env.local` (never committed) and in **Vercel Project Settings -> Environment Variables**:

```env
RESEND_API_KEY=YOUR_NEW_RESEND_API_KEY
EMAIL_FROM=ANVAYA <onboarding@resend.dev>
APP_URL=https://heritage-site-crowd-management-syst.vercel.app
NEXT_PUBLIC_APP_URL=https://heritage-site-crowd-management-syst.vercel.app
```

> **Security Notes:**
> - Never expose `RESEND_API_KEY` in client components, browser API responses, logs, or Git commits.
> - Use `ANVAYA <onboarding@resend.dev>` for development and Vercel testing without buying a custom domain or setting DNS / SPF / DKIM / MX records.
> - Ensure `EMAIL_FROM` is valid RFC-5322 format. If `EMAIL_FROM` is missing or malformed, `lib/email.js` rejects delivery cleanly with `INVALID_EMAIL_FROM` instead of pretending mail succeeded.

---

## 2. How Resend Testing Mode Works (`onboarding@resend.dev`)

When `EMAIL_FROM` uses `@resend.dev`, ANVAYA automatically operates in **Resend Testing Mode**:

- **No custom domain, DNS, SPF, DKIM, or MX setup is required.**
- **Recipient restriction enforced by Resend**: Resend only delivers messages from `onboarding@resend.dev` to:
  1. **Your verified Resend account email address**, or
  2. Official Resend test addresses (`delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`).
- Delivery attempts to other external user emails (e.g., arbitrary Gmail/Yahoo users) are **never silently rewritten** to your test email and **never reported as sent**:
  - Resend rejects unauthorized external recipients (`403 validation_error`), or optional `RESEND_VERIFIED_EMAIL` pre-filtering blocks them locally.
  - ANVAYA records the actual attempt in `EmailLog` as `failed` (`TESTING_MODE_RECIPIENT_RESTRICTED`) with an explicit explanation and communicates testing-mode status clearly in the Admin Portal.
- Synthetic automated test domains (`.test`, `.local`, `@example.com`) are marked `skipped` (`TEST_DOMAIN_SKIPPED`) so automated test suites do not flood Resend.

---

## 3. Inspecting Status & Retrying Failed Emails (Admin Portal)

Administrators can view all email logs, testing-mode restrictions, and per-booking notification statuses under:

- **Admin Portal -> Email Notifications (`/admin/notifications`)**:
  - View current sender, API key configuration status (masked), and active testing-mode status.
  - Send a manual live test email to verify Resend connectivity.
  - Filter `EmailLog` history (`SENT`, `FAILED`, `PENDING`, `SKIPPED`) and safely retry failed emails.
- **Admin Portal -> Bookings -> Booking Dossier (`/admin/bookings/[id]`)**:
  - Inspect confirmation, receipt, cancellation, and refund notification statuses for a reservation and trigger safe individual retries.
