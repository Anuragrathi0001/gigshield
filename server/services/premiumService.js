// server/services/premiumService.js — GigShield Premium Pricing Engine
// Calculates risk scores and adjusts weekly premiums based on zone/worker data.

const Zone = require('../models/Zone');

// ─── Base weekly premiums per tier (INR) ─────────────────────────────────────
const BASE_PREMIUMS = {
  basic:    29,
  standard: 49,
  premium:  79,
};

// ─── Benefit caps per tier (INR) ─────────────────────────────────────────────
const BENEFIT_CAPS = {
  basic:    500,
  standard: 1000,
  premium:  1800,
};

// ─── Max days of coverage per tier ────────────────────────────────────────────
const MAX_COVERED_DAYS = {
  basic:    3,
  standard: 5,
  premium:  7,
};

/**
 * calculateRiskScore — Rule-based initial risk score for a new worker (0–100).
 *
 * Rules:
 *   - Zone risk score:      direct contribution (0–60 points)
 *   - Platform:             swiggy adds 5 pts (historically more claims)
 *   - avgWeeklyIncome:      < ₹2000 → +10 (low-income = higher vulnerability)
 *   - City high-AQI zones:  +5 via avgAQI from zone document
 *
 * @param {Object} workerData - { zoneId, platform, avgWeeklyIncome }
 * @returns {number} riskScore (0–100)
 */
const calculateRiskScore = async (workerData) => {
  const { zoneId, platform, avgWeeklyIncome } = workerData;

  let score = 50; // Start at neutral risk

  try {
    // Fetch zone data if zoneId provided
    if (zoneId) {
      const zone = await Zone.findById(zoneId);
      if (zone) {
        // Zone risk contributes up to 30 points deviation from neutral
        const zoneContribution = ((zone.riskScore - 50) / 50) * 30;
        score += zoneContribution;

        // High flood history
        if (zone.floodHistory > 2) score += 8;

        // High average AQI in zone
        if (zone.avgAQI > 300) score += 5;
      }
    }

    // Platform adjustment
    if (platform === 'swiggy') score += 5;

    // Income vulnerability
    if (avgWeeklyIncome && avgWeeklyIncome < 2000) score += 10;
  } catch (err) {
    console.error(`⚠️ [premiumService] Risk score calculation error: ${err.message}`);
  }

  // Clamp between 0 and 100
  return Math.min(100, Math.max(0, Math.round(score)));
};

/**
 * calculateWeeklyPremium — Adjusts the base premium based on zone and worker risk.
 *
 * Adjustment rules:
 *   zone.riskScore > 70  → +₹10  (high-risk zone)
 *   zone.floodHistory > 2 → +₹8  (flood-prone area)
 *   workerRiskScore < 30  → -₹5  (low-risk worker discount)
 *   zone.avgAQI > 300     → +₹5  (hazardous air quality zone)
 *
 * @param {'basic'|'standard'|'premium'} tier
 * @param {number} workerRiskScore - Worker's riskScore (0–100)
 * @param {Object} zone - Zone document (or null if unknown)
 * @returns {Object} { tier, basePremium, adjustedPremium, adjustments }
 */
const calculateWeeklyPremium = (tier, workerRiskScore, zone) => {
  const basePremium = BASE_PREMIUMS[tier] || BASE_PREMIUMS.basic;
  const adjustments = []; // Track each adjustment for transparency
  let delta = 0;

  // Zone risk adjustment
  if (zone?.riskScore > 70) {
    delta += 10;
    adjustments.push({ reason: 'High-risk zone',         amount: +10 });
  }

  // Flood history adjustment
  if (zone?.floodHistory > 2) {
    delta += 8;
    adjustments.push({ reason: 'Flood-prone area',       amount: +8 });
  }

  // Worker low-risk discount
  if (workerRiskScore < 30) {
    delta -= 5;
    adjustments.push({ reason: 'Low-risk worker discount', amount: -5 });
  }

  // High AQI zone adjustment
  if (zone?.avgAQI > 300) {
    delta += 5;
    adjustments.push({ reason: 'Hazardous AQI zone',     amount: +5 });
  }

  const adjustedPremium = Math.max(basePremium, basePremium + delta); // Never below base

  return {
    tier,
    basePremium,
    adjustedPremium,
    adjustments,
  };
};

/**
 * getTierDetails — Returns static details for all 3 GigShield insurance tiers.
 * Used by frontend to display plan comparison.
 *
 * @returns {Array} Array of tier objects
 */
const getTierDetails = () => [
  {
    tier:            'basic',
    label:           'Basic',
    weeklyPremium:   BASE_PREMIUMS.basic,
    benefitCap:      BENEFIT_CAPS.basic,
    maxCoveredDays:  MAX_COVERED_DAYS.basic,
    description:     'Essential income protection for 3 disruption days.',
  },
  {
    tier:            'standard',
    label:           'Standard',
    weeklyPremium:   BASE_PREMIUMS.standard,
    benefitCap:      BENEFIT_CAPS.standard,
    maxCoveredDays:  MAX_COVERED_DAYS.standard,
    description:     'Enhanced protection covering up to 5 disruption days.',
  },
  {
    tier:            'premium',
    label:           'Premium',
    weeklyPremium:   BASE_PREMIUMS.premium,
    benefitCap:      BENEFIT_CAPS.premium,
    maxCoveredDays:  MAX_COVERED_DAYS.premium,
    description:     'Full-week coverage for maximum income security.',
  },
];

module.exports = { calculateRiskScore, calculateWeeklyPremium, getTierDetails };
