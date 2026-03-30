// server/models/User.js — GigShield Gig Worker Model
// Persona: Food delivery partners (Zomato / Swiggy)

const mongoose = require('mongoose');

/**
 * UserSchema — Represents a registered gig worker on GigShield.
 *
 * Key fields:
 * - riskScore: Composite risk score (0–100). Used for dynamic pricing.
 * - fraudFlags: Count of fraud trigger events on this account.
 * - deviceFingerprint: Unique device hash for Device fraud signal (20% weight).
 * - tenure: Weeks the worker has been active on the delivery platform.
 */
const UserSchema = new mongoose.Schema(
  {
    // Unique internal worker ID (e.g., "WRK-00123")
    workerId: {
      type:   String,
      unique: true,
      trim:   true,
    },

    // Full name of the gig worker
    name: {
      type:     String,
      required: [true, 'Worker name is required'],
      trim:     true,
    },

    // Primary contact number — used for SMS payout alerts via Twilio
    phone: {
      type:     String,
      required: [true, 'Phone number is required'],
      unique:   true,
      trim:     true,
    },

    // City the worker operates in (e.g., "Mumbai")
    city: {
      type: String,
      trim: true,
    },

    // Reference to the Zone document for disruption monitoring
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'Zone',
    },

    // Delivery platform affiliation
    platform: {
      type: String,
      enum: ['zomato', 'swiggy'],
    },

    // Worker's ID on their delivery platform (for order-drop outage detection)
    platformWorkerId: {
      type: String,
      trim: true,
    },

    // Average weekly earnings — used to calculate proportional payout
    avgWeeklyIncome: {
      type: Number,
      min:  0,
    },

    // Composite risk score (0–100). Higher = more risky.
    // Updated by the fraud engine after each claim or suspicious activity.
    riskScore: {
      type:    Number,
      default: 50,
      min:     0,
      max:     100,
    },

    // Device fingerprint hash — used in Device fraud signal (20% weight)
    deviceFingerprint: {
      type: String,
    },

    // Cumulative count of fraud flags raised against this worker
    fraudFlags: {
      type:    Number,
      default: 0,
      min:     0,
    },

    // Number of weeks the worker has been active on the platform
    tenure: {
      type:    Number,
      default: 0,
      min:     0,
    },

    // Whether the worker's account is currently active
    isActive: {
      type:    Boolean,
      default: true,
    },

    // UPI ID for direct payout disbursement
    upiId: {
      type: String,
      trim: true,
    },
  },
  {
    // Mongoose auto-manages createdAt and updatedAt
    timestamps: true,
  }
);

/**
 * Pre-save hook — Auto-generates workerId if not provided.
 * Format: WRK-<last 6 chars of MongoDB ObjectId>
 */
UserSchema.pre('save', async function () {
  if (!this.workerId) {
    this.workerId = `WRK-${this._id.toString().slice(-6).toUpperCase()}`;
  }
});

/**
 * Index for fast lookup by phone and zone
 */
UserSchema.index({ zoneId: 1 });
UserSchema.index({ riskScore: -1 }); // For fraud queue (highest risk first)

module.exports = mongoose.model('User', UserSchema);
