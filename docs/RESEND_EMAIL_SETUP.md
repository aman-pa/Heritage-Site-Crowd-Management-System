# Resend Transactional Email Setup & DNS Domain Verification Guide

ANVAYA uses the official [Resend](https://resend.com) Node.js SDK (`lib/email.js`) to send:

1. **Password Reset Emails** (`POST /api/auth/forgot-password`)
2. **Booking Confirmation Emails with QR Entry Pass** (on verified payment settlement)
3. **Payment Receipt Emails** (on verified payment settlement)

Delivery attempts, Resend message IDs, and domain errors are recorded in MongoDB (`EmailLog` collection) and on each confirmed `Booking.notifications` document.

---

## 1. Environment Variables

Configure these environment variables locally in `.env.local` and in **Vercel Project Settings -> Environment Variables**:

```env
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM="ANVAYA <noreply@your-verified-domain.com>"
APP_URL=https://heritage-site-crowd-management-syst.vercel.app
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Important:**
> - Never commit `.env.local` or expose `RESEND_API_KEY` in client components (`NEXT_PUBLIC_*`) or browser responses.
> - Set `APP_URL` to your deployed production domain (e.g. `https://heritage-site-crowd-management-syst.vercel.app`). In production, ANVAYA rejects `localhost` URLs when constructing password-reset and ticket pass links.
> - Use plain RFC-5322 format for `EMAIL_FROM` (e.g. `"ANVAYA <noreply@your-domain.com>"`), not Markdown links.

---

## 2. Why Custom Domain Verification Is Required (Important for `.vercel.app` Hosts)

Resend does **not** allow arbitrary sending from domains you do not control—including `*.vercel.app` subdomains—unless DNS ownership records are verified:

- Until your sending domain is verified in Resend, sending to arbitrary visitor emails from `@heritage-site-crowd-management-syst.vercel.app` will fail Resend's domain ownership check (`403 validation_error`), and the failure will be logged in `EmailLog` without blocking bookings or leaking errors to attackers.
- For **initial sandbox testing without a custom domain**, Resend lets you set `EMAIL_FROM="ANVAYA <onboarding@resend.dev>"`, which delivers strictly to the **Resend account owner's own verified email address**.
- For **production delivery to any user**, purchase/attach a domain you own (for example `anvaya-heritage.in` or `mail.yourdomain.com`) and verify it in Resend.

---

## 3. Resend Domain Verification & DNS Records

1. Log in to the [Resend Dashboard -> Domains](https://resend.com/domains) and click **Add Domain**.
2. Enter your custom sending domain or subdomain (recommended: `mail.yourdomain.com` to isolate reputation).
3. Add every DNS record shown by Resend in your DNS provider (Cloudflare, Route 53, GoDaddy, Namecheap, etc.):

| Record Type | Host / Name | Purpose | Typical Value (Copy Exact Values from Resend UI) |
| --- | --- | --- | --- |
| `TXT` | `resend._domainkey` (or `resend._domainkey.mail`) | **DKIM** cryptographic signing | `p=MIGfMA0GCSqGSIb3...` (unique public key from Resend) |
| `TXT` | `send` (or `send.mail`) | **SPF** bounce/return-path authorization | `v=spf1 include:amazonses.com ~all` |
| `MX` | `send` (or `send.mail`) | **SPF / Return-Path** mail exchanger (Priority `10`) | `feedback-smtp.<region>.amazonses.com` |
| `TXT` *(Recommended)* | `_dmarc` | **DMARC** spoofing policy | `v=DMARC1; p=quarantine; adkim=r; aspf=r;` |

4. Wait for DNS propagation and click **Verify DNS Records** in Resend until status changes to **Verified**.
5. Update `EMAIL_FROM` in Vercel Environment Variables to match that verified domain (for example: `"ANVAYA <noreply@mail.yourdomain.com>"`) and redeploy.
