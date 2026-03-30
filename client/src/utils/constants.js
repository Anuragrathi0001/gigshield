// src/utils/constants.js — Frontend constants mirroring backend

export const PREMIUM_TIERS = [
  { tier: 'BASIC',    weeklyPremium: 29,  incomeCap: 500,  label: 'Basic'    },
  { tier: 'STANDARD', weeklyPremium: 49,  incomeCap: 1000, label: 'Standard' },
  { tier: 'PREMIUM',  weeklyPremium: 79,  incomeCap: 1800, label: 'Premium'  },
];

export const TRIGGER_TYPES = {
  HEAVY_RAIN:       '🌧️ Heavy Rain',
  HEAT_WAVE:        '🔥 Heat Wave',
  FLOOD:            '🌊 Flood',
  HAZARDOUS_AQI:    '😷 Hazardous AQI',
  CURFEW:           '🚫 Curfew',
  PLATFORM_OUTAGE:  '📵 Platform Outage',
};

export const PAYOUT_STATUS_LABELS = {
  PENDING:  { label: 'Pending',  style: 'badge-yellow' },
  APPROVED: { label: 'Approved', style: 'badge-green'  },
  REJECTED: { label: 'Rejected', style: 'badge-red'    },
  PAID:     { label: 'Paid',     style: 'badge-green'  },
};
