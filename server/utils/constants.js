module.exports = {
  // Weekly pricing & caps per tier
  TIER_CONFIG: {
    basic: { premium: 29, benefitCap: 500, maxDays: 7 },
    standard: { premium: 49, benefitCap: 1000, maxDays: 7 },
    premium: { premium: 79, benefitCap: 1800, maxDays: 7 },
  },

  // Supported triggers
  TRIGGER_TYPES: ['heavy_rain', 'extreme_heat', 'severe_aqi', 'curfew', 'platform_outage'],

  // Fraud thresholds
  FRAUD_SCORE_THRESHOLDS: {
    approve: 30, // <= 30 is instant approve
    review: 70   // > 70 is flagged for review (31-70 is also review but maybe medium risk)
  }
};
