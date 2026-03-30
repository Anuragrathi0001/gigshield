// server/models/Policy.js — GigShield Weekly Income Insurance Policy
// Coverage: INCOME LOSS ONLY. Pricing: weekly only (never monthly/daily).

const mongoose = require('mongoose');

/**
 * PolicySchema — Represents one week of income insurance for a gig worker.
 *
 * Tier pricing (INR):
 *   basic:    ₹29/wk  → benefitCap ₹500
 *   standard: ₹49/wk  → benefitCap ₹1,000
 *   premium:  ₹79/wk  → benefitCap ₹1,800
 *
 * A policy is active from weekStart to weekEnd (exactly 7 days).
 * autoRenew: if true, a fresh policy is auto-created when this one expires.
 */
const PolicySchema = new mongoose.Schema(
  {
    // Reference to the worker who holds this policy
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: [true, 'Policy must be associated with a worker'],
    },

    // Insurance tier — maps to a fixed weekly premium and benefit cap
    tier: {
      type:     String,
      enum:     ['basic', 'standard', 'premium'],
      required: [true, 'Policy tier is required'],
    },

    // Policy validity window — always exactly 7 days
    weekStart: {
      type:     Date,
      required: [true, 'Week start date is required'],
    },
    weekEnd: {
      type:     Date,
      required: [true, 'Week end date is required'],
    },

    // Weekly premium paid by the worker (INR)
    premium: {
      type:     Number,
      required: true,
      min:      0,
    },

    // Maximum payout amount for this policy during the active week (INR)
    benefitCap: {
      type:     Number,
      required: true,
      min:      0,
    },

    // Lifecycle status of the policy
    status: {
      type:    String,
      enum:    ['active', 'expired', 'suspended'],
      default: 'active',
    },

    // If true, a new policy is auto-created when this expires
    autoRenew: {
      type:    Boolean,
      default: true,
    },

    // Razorpay or UPI payment reference for the premium transaction
    paymentRef: {
      type: String,
      trim: true,
    },
  },
  {
    // createdAt is managed by Mongoose timestamps
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

/**
 * Pre-save hook — Auto-sets weekEnd to exactly 7 days after weekStart.
 * Also sets premium and benefitCap from the tier at creation time.
 */
PolicySchema.pre('save', async function () {
  if (this.isModified('weekStart') && this.weekStart) {
    const end = new Date(this.weekStart);
    end.setDate(end.getDate() + 7);
    this.weekEnd = end;
  }
  if (this.isNew) {
    const tierPricing = {
      basic:    { premium: 29,  benefitCap: 500  },
      standard: { premium: 49,  benefitCap: 1000 },
      premium:  { premium: 79,  benefitCap: 1800 },
    };
    const pricing = tierPricing[this.tier];
    if (pricing) {
      if (!this.premium)    this.premium    = pricing.premium;
      if (!this.benefitCap) this.benefitCap = pricing.benefitCap;
    }
  }
});

/**
 * Indexes for fast queries
 */
PolicySchema.index({ userId: 1, status: 1 });
PolicySchema.index({ weekStart: 1, weekEnd: 1 });

module.exports = mongoose.model('Policy', PolicySchema);
