// server/models/Zone.js — GigShield City Delivery Zone
// Zones are the unit of disruption monitoring.
// Each trigger event is zone-scoped, and all active workers in a zone receive payouts.

const mongoose = require('mongoose');

/**
 * TriggerThresholdsSchema — Configurable thresholds per zone.
 * These can be overridden per zone (e.g., coastal zones may need lower rain thresholds).
 */
const TriggerThresholdsSchema = new mongoose.Schema(
  {
    rainMmPerHr: { type: Number, default: 20  }, // Heavy rain: ≥20 mm/hr
    heatCelsius: { type: Number, default: 43  }, // Extreme heat: ≥43°C
    aqiSevere:   { type: Number, default: 400 }, // Severe AQI: ≥400
  },
  { _id: false }
);

/**
 * ZoneSchema — Represents a monitored city delivery zone.
 */
const ZoneSchema = new mongoose.Schema(
  {
    // Human-readable unique zone identifier (e.g., "MUM-CENTRAL")
    zoneId: {
      type:     String,
      unique:   true,
      required: [true, 'Zone ID is required'],
      trim:     true,
      uppercase: true,
    },

    // Zone display name (e.g., "Mumbai Central")
    name: {
      type:     String,
      required: [true, 'Zone name is required'],
      trim:     true,
    },

    // City the zone belongs to
    city: {
      type:     String,
      required: [true, 'City is required'],
      trim:     true,
    },

    // State the zone belongs to
    state: {
      type:     String,
      required: [true, 'State is required'],
      trim:     true,
    },

    // GeoJSON polygon or centroid point for the zone
    // Used for map display and, optionally, geo-fencing GPS signals
    geoJSON: {
      type: mongoose.Schema.Types.Mixed,
    },

    // Composite risk score for this zone (0–100). Higher = more disruption-prone.
    riskScore: {
      type:    Number,
      default: 50,
      min:     0,
      max:     100,
    },

    // Number of flood events in this zone in the last 12 months
    floodHistory: {
      type:    Number,
      default: 0,
      min:     0,
    },

    // Average AQI recorded in this zone (rolling average)
    avgAQI: {
      type:    Number,
      default: 100,
      min:     0,
    },

    // Zone-specific parametric trigger thresholds
    triggerThresholds: {
      type:    TriggerThresholdsSchema,
      default: () => ({}),
    },

    // Whether this zone is currently being monitored
    isActive: {
      type:    Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save hook — Update updatedAt on every save (handled by timestamps: true).
 * Additional: normalize zoneId to uppercase.
 */
ZoneSchema.pre('save', async function () {
  if (this.isModified('zoneId')) {
    this.zoneId = this.zoneId.toUpperCase();
  }
});

/**
 * Indexes
 */
ZoneSchema.index({ city: 1, isActive: 1 });
ZoneSchema.index({ riskScore: -1 });

module.exports = mongoose.model('Zone', ZoneSchema);
