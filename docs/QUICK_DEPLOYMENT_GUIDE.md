# 🚀 Quick Deployment Guide - Vercel + Resend Setup

## 📋 What You Need

### Environment Variables to Add in Vercel:

```env
# ✅ Required - Database
MONGODB_URI=mongodb+srv://anvaya123:kQfoUfl02QP3rP1E@cluster0.dlekiba.mongodb.net/heritageDB?retryWrites=true&w=majority

# ✅ Required - Authentication  
JWT_SECRET=heritage_secret_key_jwt_authentication_token_2026_super_secure

# ✅ Required - Email (Get from Resend)
RESEND_API_KEY=re_YourKeyHere
EMAIL_FROM=noreply@resend.dev
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app

# ⚠️ Optional - Payment Gateway (Sandbox)
CASHFREE_CLIENT_ID=TEST11356916*********************965311
CASHFREE_CLIENT_SECRET=cfsk_ma_test_fc312ad3a8cf5124f89e************_6c4a96d7
CASHFREE_ENV=SANDBOX
CASHFREE_API_VERSION=2025-01-01
```

---

## 📧 Step 1: Get Resend API Key (5 minutes)

### 1.1 Create Account
1. Go to: **https://resend.com**
2. Click **Sign Up**
3. Use GitHub or Email to sign up
4. Verify your email

### 1.2 Generate API Key
1. After login, click **API Keys** in sidebar
2. Click **Create API Key** button
3. Name it: `ANVAYA Production`
4. Permissions: Select **Full Access**
5. Click **Create**
6. **COPY THE KEY IMMEDIATELY** - it starts with `re_`
   ```
   Example: re_abc123xyz789_YourActualKey
   ```
7. ⚠️ **Save it somewhere safe** - you won't see it again!

### 1.3 Choose Email Sender

#### Option A: Quick Testing (Use Resend's Default)
```env
EMAIL_FROM=noreply@resend.dev
```
- ✅ Works immediately
- ❌ Can only send to your own verified email
- 👍 Perfect for initial testing

#### Option B: Custom Domain (Production Ready)
```env
EMAIL_FROM=noreply@anvaya.gov.in
```
- ✅ Send to any email address
- ✅ Professional sender address
- ❌ Requires DNS verification (see below)

---

## 🌐 Step 2: Deploy to Vercel (10 minutes)

### 2.1 Connect GitHub to Vercel

1. **Go to Vercel:**
   - Visit: **https://vercel.com**
   - Click **Sign Up** (or Login if you have an account)
   - Choose **Continue with GitHub** ← Recommended

2. **Import Project:**
   - Click **Add New Project**
   - Click **Import Git Repository**
   - Find: `aman-pa/Heritage-Site-Crowd-Management-System`
   - Click **Import**

3. **Configure:**
   - Project Name: `heritage-site-crowd-management` (or your choice)
   - Framework: `Next.js` (auto-detected)
   - Root Directory: `./` (default - don't change)
   - **DON'T add environment variables yet** - do it in next step
   - Click **Deploy**

4. **Wait for Initial Deployment:**
   - Takes 2-5 minutes
   - You'll get a URL like: `https://heritage-site-crowd-management-xyz123.vercel.app`
   - **Copy this URL** - you'll need it for NEXT_PUBLIC_APP_URL

### 2.2 Add Environment Variables

1. **Open Project Settings:**
   - In Vercel dashboard, click your project name
   - Click **Settings** tab (top menu)
   - Click **Environment Variables** (left sidebar)

2. **Add Variables One by One:**
   Click **Add New** and enter each variable:

   | Variable | Value | Environment |
   |----------|-------|-------------|
   | `MONGODB_URI` | `mongodb+srv://anvaya123:kQfoUfl02QP3rP1E@cluster0.dlekiba.mongodb.net/heritageDB?retryWrites=true&w=majority` | Production, Preview, Development |
   | `JWT_SECRET` | `heritage_secret_key_jwt_authentication_token_2026_super_secure` | Production, Preview, Development |
   | `RESEND_API_KEY` | `re_YourActualKey` (from Step 1.2) | Production, Preview, Development |
   | `EMAIL_FROM` | `noreply@resend.dev` | Production, Preview, Development |
   | `NEXT_PUBLIC_APP_URL` | `https://your-actual-vercel-url.vercel.app` (from Step 2.1) | Production, Preview, Development |
   | `CASHFREE_CLIENT_ID` | `TEST11356916*********************965311` (see .env.local) | Production, Preview, Development |
   | `CASHFREE_CLIENT_SECRET` | `cfsk_ma_test_fc312ad3a8cf51*****************_6c4a96d7` (see .env.local) | Production, Preview, Development |
   | `CASHFREE_ENV` | `SANDBOX` | Production, Preview, Development |
   | `CASHFREE_API_VERSION` | `2025-01-01` | Production, Preview, Development |

3. **Important Tips:**
   - For each variable, check all three environments: **Production**, **Preview**, **Development**
   - No quotes needed around values
   - No spaces before/after values
   - Click **Add** after each variable

### 2.3 Redeploy with New Variables

1. Click **Deployments** tab
2. Click on the top (latest) deployment
3. Click **...** (three dots) → **Redeploy**
4. Click **Redeploy** to confirm
5. Wait 2-3 minutes for redeployment

---

## ✅ Step 3: Test Your Deployment (5 minutes)

### 3.1 Test Website Access
1. Visit your Vercel URL: `https://your-app.vercel.app`
2. Should see ANVAYA homepage
3. Try navigation - all pages should work

### 3.2 Test Admin Login
1. Go to: `https://your-app.vercel.app/login`
2. Login with:
   - Email: `admin@virasat.gov.in`
   - Password: `Virasat@Admin2026!`
3. Should access admin dashboard

### 3.3 Test Email (If Using resend.dev)
1. Go to: `https://your-app.vercel.app/register`
2. Register with **YOUR OWN EMAIL** (the one you used for Resend)
3. Check your email inbox
4. ✅ Success if you receive confirmation email

---

## 🔧 Optional: Custom Domain Email (Production)

### Why Do This?
- ✅ Send emails from your own domain (`noreply@anvaya.gov.in`)
- ✅ Send to ANY email address (not just yours)
- ✅ Professional appearance
- ✅ Better deliverability

### Prerequisites:
- You own a domain (e.g., `anvaya.gov.in`, `heritage-india.com`)
- Access to DNS settings

### Steps:

#### 1. Add Domain in Resend
1. In Resend dashboard, click **Domains** (sidebar)
2. Click **Add Domain**
3. Enter your domain: `anvaya.gov.in`
4. Click **Add**

#### 2. Get DNS Records
Resend will show you 4 DNS records to add:

**Example (yours will be different):**
```
1. TXT Record (Verification)
   Name: @
   Value: resend_verify=abc123xyz456...

2. MX Record (Email Receiving)
   Name: @
   Priority: 10
   Value: feedback-smtp.resend.com

3. TXT Record (DKIM)
   Name: resend._domainkey
   Value: p=MIGfMA0GCSqGSIb3DQEBAQUAA4GN...

4. TXT Record (DMARC)
   Name: _dmarc
   Value: v=DMARC1; p=none; pct=100; rua=mailto:dmarc@resend.com
```

#### 3. Add DNS Records

**If using Cloudflare:**
1. Login to Cloudflare
2. Select your domain
3. Go to **DNS** → **Records**
4. Click **Add record**
5. Add each of the 4 records from Resend
6. Click **Save**

**If using GoDaddy:**
1. Login to GoDaddy
2. Go to **My Products** → **Domain**
3. Click **DNS** next to your domain
4. Add each record under **DNS Records**

**If using Namecheap:**
1. Login to Namecheap
2. Go to **Domain List** → **Manage**
3. Click **Advanced DNS** tab
4. Add each record

#### 4. Verify Domain in Resend
1. Return to Resend dashboard
2. Click **Verify DNS Records**
3. Wait for verification (can take 1-48 hours)
4. Status will change from "Pending" to "Verified"

#### 5. Update Vercel Environment Variable
Once verified:
1. Go to Vercel → Settings → Environment Variables
2. Edit `EMAIL_FROM`
3. Change to: `noreply@anvaya.gov.in` (your domain)
4. Click **Save**
5. Redeploy

---

## 🐛 Troubleshooting

### ❌ Email Not Sending

**Check 1: Resend API Key**
- Must start with `re_`
- No extra spaces or quotes
- Added correctly in Vercel

**Check 2: EMAIL_FROM**
- For testing: Use `noreply@resend.dev`
- For production: Domain must be verified in Resend

**Check 3: Check Logs**
- Vercel: Deployments → Functions → View Logs
- Resend: Dashboard → Logs → Check delivery status

**Check 4: Spam Folder**
- Initial emails might go to spam
- Mark as "Not Spam" and add to contacts

### ❌ Build Failing in Vercel

**Check 1: Environment Variables**
- All required variables added?
- No typos in variable names?
- Redeployed after adding variables?

**Check 2: MongoDB Connection**
- MongoDB Atlas allows all IPs (0.0.0.0/0)?
- Or add Vercel IP ranges to whitelist

**Check 3: Check Build Logs**
- Click on deployment → View build logs
- Look for specific error messages

### ❌ Domain Verification Taking Too Long

**What to do:**
1. Check DNS records with: https://dnschecker.org
2. Ensure no typos in DNS records
3. Wait 24-48 hours for DNS propagation
4. Contact your DNS provider if stuck

---

## 📊 Vercel Dashboard Overview

After successful deployment, you'll see:

```
📁 Project: heritage-site-crowd-management
├── 🌐 Domains
│   └── https://heritage-site-crowd-management-xyz123.vercel.app
├── 🚀 Deployments
│   ├── Production (main branch)
│   ├── Preview (feature branches)
│   └── Development (local dev)
├── ⚙️ Settings
│   ├── Environment Variables (✅ Added)
│   ├── Domains (Optional: Add custom domain)
│   └── Git Integration
└── 📈 Analytics
    └── Visitor stats
```

---

## 🎯 Success Checklist

### Resend Setup:
- [ ] ✅ Created Resend account
- [ ] ✅ Generated API key (saved securely)
- [ ] ✅ Chose email sender (resend.dev or custom domain)
- [ ] ⚠️ Domain verified (if using custom domain)

### Vercel Deployment:
- [ ] ✅ Connected GitHub repository
- [ ] ✅ Deployed to Vercel
- [ ] ✅ Added all environment variables
- [ ] ✅ Redeployed after adding variables
- [ ] ✅ Copied Vercel URL

### Testing:
- [ ] ✅ Website loads successfully
- [ ] ✅ Admin login works
- [ ] ✅ Email sending works (to your email at minimum)
- [ ] ✅ All pages accessible

---

## 📞 Need Help?

### Quick Links:
- **Resend Dashboard:** https://resend.com/overview
- **Vercel Dashboard:** https://vercel.com/dashboard
- **MongoDB Atlas:** https://cloud.mongodb.com
- **DNS Checker:** https://dnschecker.org

### Common Resources:
- **Resend Docs:** https://resend.com/docs/send-with-nextjs
- **Vercel Docs:** https://vercel.com/docs/concepts/projects/environment-variables
- **Next.js Docs:** https://nextjs.org/docs/deployment

### If Stuck:
1. Check Vercel deployment logs
2. Check Resend email logs
3. Verify all environment variables are correct
4. Ensure MongoDB allows Vercel connections
5. Try using `noreply@resend.dev` for testing first

---

## 🎉 You're Done!

Your ANVAYA Heritage Tourism Platform is now live on Vercel with email capabilities!

**Share your deployment:**
```
🌐 Live Site: https://your-app.vercel.app
📧 Email: Powered by Resend
🗄️ Database: MongoDB Atlas
💳 Payments: Cashfree (Sandbox)
```

**Next Steps:**
1. Add custom domain in Vercel (optional)
2. Verify your email domain in Resend (for production)
3. Switch Cashfree to production mode (when ready)
4. Enable AWS S3 for image storage (optional)
5. Set up monitoring and analytics

