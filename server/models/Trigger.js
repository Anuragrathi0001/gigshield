// server/models/Trigger.js — GigShield Parametric Disruption Trigger
// Triggers are detected automatically by the disruptionMonitor cron job.
// When validated, payouts are auto-disbursed to all active workers in the zone.

const mongoose = require('mongoose');

/**
 * TriggerSchema — Records a detected parametric disruption event in a zone.
 *
 * Trigger types and their thresholds:
 *   heavy_rain      → rainfall ≥ 20 mm/hr
 *   extreme_heat    → temperature ≥ 43°C
 *   flood           → IMD Red Alert
 *   severe_aqi      → AQI ≥ 400
 *   curfew          → Admin-declared curfew in zone
 *   platform_outage → >80% drop in platform orders
 */
const TriggerSchema = new mongoose.Schema(
  {
    // Zone where the disruption was detected
    zoneId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Zone',
      required: [true, 'Trigger must reference a zone'],
    },

    // Category of disruption trigger
    type: {
      type: String,
      enum: [
        'heavy_rain',
        'extreme_heat',
        'flood',
        'severe_aqi',
        'curfew',
        'platform_outage',
      ],
      required: [true, 'Trigger type is required'],
    },

    // Human-readable threshold string (e.g., "≥20mm/hr", "≥43°C", "AQI≥400")
    threshold: {
      type: String,
      trim: true,
    },

    // Raw data snapshot from the data source at detection time
    // e.g., { rainMmPerHr: 25.3, source: 'OpenWeather', tempCelsius: 44.1, aqiValue: 420 }
    dataSnapshot: {
      type: mongoose.Schema.Types.Mixed,
    },

    // List of active policies affected by this trigger (for audit trail)
    affectedPolicies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref:  'Policy',
      },
    ],

    // Lifecycle status of the trigger
    status: {
      type:    String,
      enum:    ['detected', 'validated', 'expired'],
      default: 'detected',
    },

    // Timestamp when the trigger was first detected by the cron job
    detectedAt: {
      type:    Date,
      default: Date.now,
    },

    // Timestamp when the trigger was validated and payouts were initiated
    validatedAt: {
      type: Date,
    },

    // Timestamp when the trigger event is considered over
    expiresAt: {
      type: Date,
    },
  },
  {
    // No updatedAt needed — triggers are append-only events
    timestamps: { createdAt: false, updatedAt: false },
  }
);

/**
 * Pre-save hook — Set validatedAt when status changes to 'validated'.
 * Also auto-sets expiresAt to 3 hours after detection if not provided.
 */
TriggerSchema.pre('save', async function () {
  if (this.isModified('status') && this.status === 'validated' && !this.validatedAt) {
    this.validatedAt = new Date();
  }
  if (!this.expiresAt && this.detectedAt) {
    this.expiresAt = new Date(this.detectedAt.getTime() + 3 * 60 * 60 * 1000);
  }
});

/**
 * Indexes
 */
TriggerSchema.index({ zoneId: 1, status: 1 });
TriggerSchema.index({ detectedAt: -1 });
TriggerSchema.index({ type: 1 });

module.exports = mongoose.model('Trigger', TriggerSchema);
