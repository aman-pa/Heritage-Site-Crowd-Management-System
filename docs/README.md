# 📚 ANVAYA Documentation

This folder contains all technical documentation for the ANVAYA Heritage Tourism Platform.

## 📖 Quick Start

### For Deployment:
1. **[QUICK_DEPLOYMENT_GUIDE.md](./QUICK_DEPLOYMENT_GUIDE.md)** - Fast deployment to Vercel with Resend
2. **[VERCEL_RESEND_SETUP_GUIDE.md](./VERCEL_RESEND_SETUP_GUIDE.md)** - Detailed Vercel & Resend setup

### For Development:
1. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System architecture overview
2. **[DATABASE_DESIGN.md](./DATABASE_DESIGN.md)** - MongoDB schema and design
3. **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** - API endpoints reference

## 📑 Documentation Index

### Deployment & Configuration
| Document | Description |
|----------|-------------|
| [QUICK_DEPLOYMENT_GUIDE.md](./QUICK_DEPLOYMENT_GUIDE.md) | Step-by-step Vercel deployment with environment variables |
| [VERCEL_RESEND_SETUP_GUIDE.md](./VERCEL_RESEND_SETUP_GUIDE.md) | Comprehensive Resend email service setup |
| [RESEND_EMAIL_SETUP.md](./RESEND_EMAIL_SETUP.md) | Email service integration details |
| [MONGODB_FIX_INSTRUCTIONS.md](./MONGODB_FIX_INSTRUCTIONS.md) | MongoDB Atlas connection troubleshooting |
| [IMAGE_UPLOAD_FIX_SUMMARY.md](./IMAGE_UPLOAD_FIX_SUMMARY.md) | Image upload issue resolution guide |

### Architecture & Design
| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, tech stack, folder structure |
| [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) | MongoDB collections, schemas, relationships |
| [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) | File organization and module breakdown |
| [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) | Feature roadmap and development phases |

### Integration & Security
| Document | Description |
|----------|-------------|
| [PAYMENT_INTEGRATION.md](./PAYMENT_INTEGRATION.md) | Cashfree payment gateway integration |
| [SECURITY.md](./SECURITY.md) | Security practices and authentication flow |
| [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) | Complete API endpoints reference |

## 🚀 Common Tasks

### Deploy to Production
```bash
# 1. Read deployment guide
docs/QUICK_DEPLOYMENT_GUIDE.md

# 2. Set up Resend email
docs/VERCEL_RESEND_SETUP_GUIDE.md

# 3. Deploy to Vercel
vercel --prod
```

### Fix MongoDB Connection
```bash
# 1. Read troubleshooting guide
docs/MONGODB_FIX_INSTRUCTIONS.md

# 2. Test connection
node scripts/test-db-connection.mjs
```

### Understand Architecture
```bash
# 1. Read architecture overview
docs/ARCHITECTURE.md

# 2. Study database design
docs/DATABASE_DESIGN.md

# 3. Review API endpoints
docs/API_DOCUMENTATION.md
```

## 📞 Need Help?

### Quick Links
- **Main README:** [../README.md](../README.md)
- **Environment Setup:** [../.env.example](../.env.example)
- **Scripts:** [../scripts/](../scripts/)
- **Tests:** [../tests/](../tests/)

### Common Issues
1. **Image upload failing?** → [IMAGE_UPLOAD_FIX_SUMMARY.md](./IMAGE_UPLOAD_FIX_SUMMARY.md)
2. **MongoDB not connecting?** → [MONGODB_FIX_INSTRUCTIONS.md](./MONGODB_FIX_INSTRUCTIONS.md)
3. **Email not sending?** → [VERCEL_RESEND_SETUP_GUIDE.md](./VERCEL_RESEND_SETUP_GUIDE.md)
4. **Payment gateway issues?** → [PAYMENT_INTEGRATION.md](./PAYMENT_INTEGRATION.md)

## 🔄 Document Updates

All documentation is kept up-to-date with code changes. If you find outdated information, please update the relevant document and commit the changes.

---

**Last Updated:** December 2026  
**Version:** 1.0.0  
**Platform:** ANVAYA - Where Heritage Connects Generations
