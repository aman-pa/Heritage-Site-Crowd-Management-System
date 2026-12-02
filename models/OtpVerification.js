import mongoose from 'mongoose';

const OtpVerificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['PASSWORD_RESET'],
      default: 'PASSWORD_RESET',
      required: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    otpSalt: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
      min: 1,
    },
    status: {
      type: String,
      enum: [
        'pending',
        'verified',
        'completed',
        'expired',
        'invalidated',
        'locked',
        'delivery_failed',
      ],
      default: 'pending',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    invalidatedAt: {
      type: Date,
      default: null,
    },
    resetTokenHash: {
      type: String,
      default: null,
      select: false,
      index: true,
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
    },
    resetTokenUsedAt: {
      type: Date,
      default: null,
    },
    emailLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailLog',
      default: null,
    },
    requestIp: {
      type: String,
      default: null,
    },
    cleanupAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

OtpVerificationSchema.index({ user: 1, purpose: 1, status: 1, createdAt: -1 });
OtpVerificationSchema.index({ email: 1, purpose: 1, status: 1, createdAt: -1 });
OtpVerificationSchema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.OtpVerification ||
  mongoose.model('OtpVerification', OtpVerificationSchema);
