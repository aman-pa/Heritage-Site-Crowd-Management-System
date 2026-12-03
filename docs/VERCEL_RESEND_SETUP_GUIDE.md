# Vercel + Resend Email Setup Guide

## Overview
This guide will help you configure email delivery for the ANVAYA Heritage Tourism Platform using Resend and deploy to Vercel.

---

## Part 1: Resend Setup (Email Service)

### Step 1: Create Resend Account
1. Go to https://resend.com
2. Click **Sign Up** (or **Login** if you have an account)
3. Sign up with your email or GitHub account
4. Verify your email address

### Step 2: Get Your API Key
1. After logging in, go to **API Keys** in the left sidebar
2. Click **Create API Key** button
3. Give it a name: `ANVAYA Production`
4. Select permissions: **Full Access** (or **Sending access** at minimum)
5. Click **Create**
6. **IMPORTANT:** Copy the API key immediately (it starts with `re_`)
   ```
   Example: re_123456789abcdefghijklmnopqrstuvwxyz
   ```
7. Save it securely - you won't be able to see it again!

### Step 3: Verify Your Domain (Required for Production)

#### Option A: Use Resend's Testing Domain (Quick Start - Limited)
- Resend provides `onboarding@resend.dev` for testing
- **Limitation:** Can only send to your own verified email
- **Good for:** Initial testing before domain verification

#### Option B: Verify Your Custom Domain (Recommended for Production)

**Prerequisites:**
- You need a domain name (e.g., `anvaya.gov.in` or `heritage-india.com`)
- Access to your domain's DNS settings

**Steps:**

1. **Add Domain in Resend:**
   - In Resend dashboard, go to **Domains** in the left sidebar
   - Click **Add Domain**
   - Enter your domain: `anvaya.gov.in` (or your domain)
   - Click **Add**

2. **Configure DNS Records:**
   Resend will show you DNS records to add. You'll need to add these in your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.):

   **Example DNS Records:**
   ```
   Type: TXT
   Name: @ (or your domain)
   Value: resend_verify=abc123xyz456...
   
   Type: MX
   Name: @ 
   Priority: 10
   Value: feedback-smtp.resend.com
   
   Type: TXT
   Name: resend._domainkey
   Value: p=MIGfMA0GCSqGSIb3DQEBAQUAA4GN... (long key)
   
   Type: TXT
   Name: _dmarc
   Value: v=DMARC1; p=none; pct=100; rua=mailto:dmarc@resend.com
   ```

3. **Verify Domain:**
   - After adding DNS records, return to Resend dashboard
   - Click **Verify Domain** button
   - Resend will check if DNS records are configured correctly
   - **Note:** DNS propagation can take 1-48 hours
   - You can check status in the Resend dashboard

4. **Choose Sender Email:**
   Once verified, you can send from any email at your domain:
   ```
   noreply@anvaya.gov.in
   bookings@anvaya.gov.in
   support@heritage-india.com
   ```

---

## Part 2: Vercel Deployment & Configuration

### Step 1: Deploy to Vercel

#### Method 1: Deploy via GitHub (Recommended)

1. **Push Code to GitHub:**
   ```bash
   git push heritage main
   ```

2. **Connect to Vercel:**
   - Go to https://vercel.com
   - Click **Sign Up** or **Login** (use GitHub login recommended)
   - Click **Add New Project**
   - Click **Import Git Repository**
   - Select your GitHub repository: `aman-pa/Heritage-Site-Crowd-Management-System`
   - Click **Import**

3. **Configure Project:**
   - **Project Name:** `heritage-site-crowd-management` (or your choice)
   - **Framework Preset:** Next.js (should auto-detect)
   - **Root Directory:** `./` (default)
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `.next` (default)
   - Click **Deploy** (DON'T add environment variables yet - we'll do that next)

#### Method 2: Deploy via Vercel CLI (Alternative)

```bash
# Install Vercel CLI globally
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel
```

### Step 2: Add Environment Variables in Vercel

After deployment, add these environment variables:

1. **Go to Project Settings:**
   - In Vercel dashboard, click on your project
   - Click **Settings** tab
   - Click **Environment Variables** in the left sidebar

2. **Add Each Variable:**
   Click **Add New** for each of these:

#### Required Variables:

| Variable Name | Value | Notes |
|--------------|-------|-------|
| `MONGODB_URI` | `mongodb+srv://anvaya123:kQfoUfl02QP3rP1E@cluster0.dlekiba.mongodb.net/heritageDB?retryWrites=true&w=majority` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | `heritage_secret_key_jwt_authentication_token_2026_super_secure` | Your JWT secret (use same as local) |
| `RESEND_API_KEY` | `re_YourActualAPIKey123456789` | From Resend dashboard (Step 2) |
| `EMAIL_FROM` | `noreply@resend.dev` (testing) or `noreply@anvaya.gov.in` (production) | Verified sender email |
| `NEXT_PUBLIC_APP_URL` | `https://heritage-site-crowd-management-syst.vercel.app` | Your Vercel deployment URL |

#### Optional Variables (Payment Gateway):

| Variable Name | Value | Notes |
|--------------|-------|-------|
| `CASHFREE_CLIENT_ID` | `TEST11356916*********************965311` | Cashfree sandbox ID (see .env.local for full value) |
| `CASHFREE_CLIENT_SECRET` | `cfsk_ma_test_fc312ad3a8cf51*****************_6c4a96d7` | Cashfree sandbox secret (see .env.local for full value) |
| `CASHFREE_ENV` | `SANDBOX` | Environment (SANDBOX or PRODUCTION) |
| `CASHFREE_API_VERSION` | `2025-01-01` | API version |

#### Optional Variables (AWS S3 for Production Images):

| Variable Name | Value | Notes |
|--------------|-------|-------|
| `AWS_REGION` | `ap-south-1` | AWS region |
| `AWS_ACCESS_KEY_ID` | `AKIA...` | Real AWS key (not LOCAL_DEV) |
| `AWS_SECRET_ACCESS_KEY` | `...` | Real AWS secret |
| `AWS_S3_BUCKET_NAME` | `heritage-site-media` | Your S3 bucket name |

3. **Environment Scope:**
   - For each variable, select **Production**, **Preview**, and **Development**
   - Or select specific environments as needed

4. **Click Add** for each variable

### Step 3: Redeploy After Adding Variables

1. Go to **Deployments** tab
2. Click on the latest deployment
3. Click **...** (three dots menu)
4. Click **Redeploy**
5. Check **Use existing Build Cache** (optional)
6. Click **Redeploy**

---

## Part 3: Testing Email Delivery

### Local Testing (Before Deployment)

1. **Update .env.local:**
   ```env
   # Add these to your .env.local file
   RESEND_API_KEY=re_YourActualAPIKey123456789
   EMAIL_FROM=noreply@resend.dev
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

2. **Restart Server:**
   ```bash
   npm run dev
   ```

3. **Test Registration:**
   - Go to http://localhost:3000/register
   - Create a new account
   - Check your email for confirmation

### Production Testing (After Vercel Deployment)

1. **Get Your Vercel URL:**
   - In Vercel dashboard, copy your deployment URL
   - Example: `https://heritage-site-crowd-management-syst.vercel.app`

2. **Update NEXT_PUBLIC_APP_URL:**
   - Go to Vercel → Settings → Environment Variables
   - Update `NEXT_PUBLIC_APP_URL` with your actual Vercel URL
   - Redeploy

3. **Test Live Site:**
   - Visit your Vercel URL
   - Register a new account
   - Check email delivery

---

## Part 4: DNS Domain Verification (Detailed Steps)

### For Different DNS Providers:

#### Cloudflare:
1. Login to Cloudflare
2. Select your domain
3. Go to **DNS** tab
4. Click **Add record**
5. Add each DNS record from Resend
6. Click **Save**

#### GoDaddy:
1. Login to GoDaddy
2. Go to **My Products** → **DNS**
3. Click **Add** in DNS Records section
4. Select record type (TXT, MX, etc.)
5. Enter Name and Value from Resend
6. Click **Save**

#### Namecheap:
1. Login to Namecheap
2. Go to **Domain List** → **Manage**
3. Click **Advanced DNS** tab
4. Click **Add New Record**
5. Select Type, enter Host and Value
6. Click **Save**

#### AWS Route 53:
1. Go to Route 53 console
2. Click on your hosted zone
3. Click **Create record**
4. Enter values from Resend
5. Click **Create records**

### Verify DNS Propagation:
```bash
# Check TXT record
nslookup -type=TXT resend._domainkey.yourdomain.com

# Check MX record
nslookup -type=MX yourdomain.com

# Or use online tools:
# https://mxtoolbox.com/SuperTool.aspx
# https://dnschecker.org/
```

---

## Quick Reference: Environment Variables

### Local Development (.env.local):
```env
# MongoDB
MONGODB_URI=mongodb+srv://anvaya123:kQfoUfl02QP3rP1E@cluster0.dlekiba.mongodb.net/heritageDB?retryWrites=true&w=majority

# Authentication
JWT_SECRET=heritage_secret_key_jwt_authentication_token_2026_super_secure

# Email (Resend)
RESEND_API_KEY=re_YourActualAPIKey123456789
EMAIL_FROM=noreply@resend.dev
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Payment Gateway (Sandbox - see .env.local for actual values)
CASHFREE_CLIENT_ID=TEST11356916*********************965311
CASHFREE_CLIENT_SECRET=cfsk_ma_test_fc312ad3a8cf51*****************_6c4a96d7
CASHFREE_ENV=SANDBOX
CASHFREE_API_VERSION=2025-01-01

# Optional: AWS S3
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=AKIA_LOCAL_DEV_KEY
AWS_SECRET_ACCESS_KEY=LOCAL_DEV_SECRET_KEY
AWS_S3_BUCKET_NAME=heritage-site-media-local
```

### Production (Vercel Environment Variables):
Same as above, but:
- `NEXT_PUBLIC_APP_URL` = Your Vercel URL
- `EMAIL_FROM` = Your verified domain email
- AWS credentials = Real AWS keys (if using S3)

---

## Troubleshooting

### Email Not Sending:

1. **Check Resend API Key:**
   - Verify it starts with `re_`
   - Ensure no extra spaces or quotes
   - Regenerate if needed

2. **Check Email From Address:**
   - For testing: Use `noreply@resend.dev`
   - For production: Use verified domain email
   - Don't use Gmail, Yahoo, etc. - they won't work

3. **Check Logs:**
   - Vercel: Go to Deployment → Functions → Select function → View logs
   - Resend: Go to Logs tab to see delivery attempts

4. **Check Spam Folder:**
   - Emails might be filtered as spam initially
   - Add to safe senders list

### Domain Verification Issues:

1. **DNS Not Propagating:**
   - Wait 24-48 hours
   - Use `nslookup` to check
   - Some providers are slower than others

2. **Wrong DNS Records:**
   - Double-check Type, Name, and Value
   - Remove any extra spaces
   - Don't add http:// or https://

3. **Multiple MX Records:**
   - Ensure Resend's MX record has lower priority number (10)
   - Remove conflicting MX records

### Vercel Deployment Issues:

1. **Build Failing:**
   - Check build logs in Vercel
   - Ensure all dependencies are in package.json
   - Run `npm run build` locally to test

2. **Environment Variables Not Working:**
   - Ensure variables are added to correct environment
   - Redeploy after adding variables
   - Check for typos in variable names

3. **MongoDB Connection Failing:**
   - Add Vercel's IP ranges to MongoDB Atlas whitelist
   - Or allow all IPs (0.0.0.0/0) temporarily for testing

---

## Security Best Practices

1. **Never commit .env files:**
   - Ensure `.env.local` is in `.gitignore`
   - Never push secrets to GitHub

2. **Rotate API keys regularly:**
   - Change Resend API key every 90 days
   - Update in Vercel after rotation

3. **Use different keys for environments:**
   - Separate Resend API keys for dev/staging/prod
   - Different MongoDB databases for each environment

4. **Monitor usage:**
   - Check Resend logs for suspicious activity
   - Set up alerts in Vercel

---

## Support & Resources

- **Resend Documentation:** https://resend.com/docs
- **Vercel Documentation:** https://vercel.com/docs
- **MongoDB Atlas:** https://cloud.mongodb.com
- **DNS Checker:** https://dnschecker.org/

---

## Summary Checklist

### Resend Setup:
- [ ] Create Resend account
- [ ] Generate API key (save it!)
- [ ] Verify domain (optional but recommended)
- [ ] Test email sending

### Vercel Setup:
- [ ] Deploy to Vercel
- [ ] Add all environment variables
- [ ] Redeploy after adding variables
- [ ] Test production site

### Testing:
- [ ] Test local email (dev environment)
- [ ] Test production email (Vercel)
- [ ] Check email delivery logs
- [ ] Verify all functionality works

---

## Need Help?

If you encounter issues:
1. Check Vercel deployment logs
2. Check Resend delivery logs
3. Verify all environment variables are correct
4. Ensure MongoDB Atlas allows Vercel IPs
5. Test email sending from Resend dashboard directly

