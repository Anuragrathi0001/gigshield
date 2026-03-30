// server/services/fraudService.js — GigShield Multi-Signal Fraud Detection Engine
//
// Signal weights:
//   GPS      — 30 points max  (location consistency)
//   Behavior — 30 points max  (claim pattern analysis)
//   Device   — 20 points max  (device fingerprint integrity)
//   Network  — 20 points max  (network anomaly, mocked)
//
// Score interpretation:
//   0–30   → APPROVE  (low risk, auto-payout)
//   31–70  → REVIEW   (manual admin review required)
//   71–100 → BLOCK    (high risk, payout rejected)

const Claim = require('../models/Claim');
const User  = require('../models/User');

// ─── GPS Signal (0–30 points) ─────────────────────────────────────────────────

/**
 * scoreGPS — Evaluates worker's GPS signal for claim legitimacy.
 *
 * Scoring rules:
 *   No GPS snapshot in last 30 min     → +15  (suspicious: no location proof)
 *   Worker GPS outside trigger zone    → +25  (not in the disrupted area)
 *   Worker speed > 60 km/h during disruption → +10  (too fast for delivery)
 *
 * @param {Object} worker  - Worker (User) document
 * @param {Object} trigger - Trigger document
 * @returns {number} GPS fraud score (0–30)
 */
const scoreGPS = (worker, trigger) => {
  let score = 0;

  // In production: attach real GPS snapshot to worker on each delivery ping.
  // For now, simulate based on worker data availability.

  // Rule 1: No GPS data available (no deviceFingerprint = likely no app tracking)
  if (!worker.deviceFingerprint) {
    score += 15;
  }

  // Rule 2: Worker's zone doesn't match trigger zone
  // Compare worker's registered zoneId with the trigger's zoneId
  if (worker.zoneId && trigger.zoneId) {
    const workerZone  = worker.zoneId.toString();
    const triggerZone = trigger.zoneId.toString();
    if (workerZone !== triggerZone) {
      score += 25; // Worker registered in a different zone than where disruption occurred
    }
  }

  // Rule 3: High riskScore workers are flagged for suspicious movement patterns
  // (In production: check actual GPS speed from telemetry)
  if (worker.riskScore > 80) {
    score += 10;
  }

  return Math.min(30, score); // Cap at 30
};

// ─── Behavioral Signal (0–30 points) ─────────────────────────────────────────

/**
 * scoreBehavior — Evaluates claim frequency and pattern anomalies.
 *
 * Scoring rules:
 *   >3 claims in last 30 days              → +15 (claim farming pattern)
 *   Claim created within 2 min of trigger  → +10 (suspiciously fast)
 *   Never made a delivery in trigger zone  → +5  (zone unfamiliar)
 *   fraudFlags > 2 on worker account       → +10 (repeated offender)
 *   Cap at 30.
 *
 * @param {Object} worker    - Worker document
 * @param {Object} claim     - Claim being evaluated
 * @param {Object} trigger   - Trigger that caused the claim
 * @param {number} claimCountLast30Days - Pre-fetched count of recent claims
 * @returns {number} Behavior fraud score (0–30)
 */
const scoreBehavior = (worker, claim, trigger, claimCountLast30Days = 0) => {
  let score = 0;

  // Rule 1: Excessive claims in last 30 days
  if (claimCountLast30Days > 3) {
    score += 15;
  }

  // Rule 2: Claim created very shortly after trigger detected (suspicious speed)
  if (trigger.detectedAt && claim.createdAt) {
    const diffMs = new Date(claim.createdAt) - new Date(trigger.detectedAt);
    const diffMinutes = diffMs / (1000 * 60);
    if (diffMinutes <= 2) {
      score += 10;
    }
  }

  // Rule 3: Worker's registered zone doesn't match trigger zone (zone unfamiliar)
  if (worker.zoneId && trigger.zoneId) {
    if (worker.zoneId.toString() !== trigger.zoneId.toString()) {
      score += 5;
    }
  }

  // Rule 4: Worker has prior fraud flags
  if (worker.fraudFlags > 2) {
    score += 10;
  }

  return Math.min(30, score); // Cap at 30
};

// ─── Device Signal (0–20 points) ─────────────────────────────────────────────

/**
 * scoreDevice — Detects shared or missing device fingerprints.
 *
 * Scoring rules:
 *   deviceFingerprint on >2 accounts → +20 (shared device fraud ring)
 *   deviceFingerprint null or empty  → +10 (no device tracking)
 *   Otherwise                        → 0
 *
 * @param {Object} worker                - Worker document
 * @param {number} deviceAccountCount   - How many accounts share this fingerprint
 * @returns {number} Device fraud score (0–20)
 */
const scoreDevice = (worker, deviceAccountCount = 1) => {
  if (!worker.deviceFingerprint) {
    return 10; // No device tracking data
  }
  if (deviceAccountCount > 2) {
    return 20; // Fingerprint shared across multiple accounts
  }
  return 0;
};

// ─── Network Signal (0–20 points) ────────────────────────────────────────────

/**
 * scoreNetwork — Mock network anomaly check.
 * In production: check if IP is a VPN/proxy, if multiple workers share same IP.
 *
 * Distribution: 80% → 0, 15% → 10, 5% → 20
 *
 * @returns {number} Network fraud score (0 | 10 | 20)
 */
const scoreNetwork = () => {
  const rand = Math.random();
  if (rand < 0.80) return 0;  // 80% — clean network
  if (rand < 0.95) return 10; // 15% — suspicious
  return 20;                   //  5% — high anomaly (VPN/proxy detected)
};

// ─── Main: calculateFraudScore ────────────────────────────────────────────────

/**
 * calculateFraudScore — Computes the composite fraud score for a claim.
 *
 * @param {Object} claim   - Claim document (partially built, not yet saved)
 * @param {Object} worker  - Worker (User) document
 * @param {Object} trigger - Trigger document
 * @returns {Promise<Object>} {
 *   totalScore: number,
 *   signals: { gps, behavior, device, network },
 *   recommendation: 'approve' | 'review' | 'block'
 * }
 */
const calculateFraudScore = async (claim, worker, trigger) => {
  try {
    // ── Prefetch data needed for scoring ──

    // Count claims by this worker in the last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const claimCountLast30Days = await Claim.countDocuments({
      userId:    worker._id,
      createdAt: { $gte: thirtyDaysAgo },
    });

    // Count how many accounts share this device fingerprint
    let deviceAccountCount = 1;
    if (worker.deviceFingerprint) {
      deviceAccountCount = await User.countDocuments({
        deviceFingerprint: worker.deviceFingerprint,
      });
    }

    // ── Score each signal ──
    const gps      = scoreGPS(worker, trigger);
    const behavior = scoreBehavior(worker, claim, trigger, claimCountLast30Days);
    const device   = scoreDevice(worker, deviceAccountCount);
    const network  = scoreNetwork();

    // ── Composite total (capped at 100) ──
    const totalScore = Math.min(100, gps + behavior + device + network);

    // ── Risk recommendation ──
    let recommendation;
    if (totalScore <= 30)      recommendation = 'approve';
    else if (totalScore <= 70) recommendation = 'review';
    else                       recommendation = 'block';

    return {
      totalScore,
      signals: { gps, behavior, device, network },
      recommendation,
    };
  } catch (err) {
    console.error(`❌ [fraudService] Error calculating fraud score: ${err.message}`);
    // Fail-safe: return medium risk for review rather than auto-approving
    return {
      totalScore:     50,
      signals:        { gps: 15, behavior: 15, device: 10, network: 10 },
      recommendation: 'review',
    };
  }
};

module.exports = { calculateFraudScore };
