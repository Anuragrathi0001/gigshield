// utils/scoreUtils.js — Fraud score aggregation utilities

const { FRAUD_SIGNAL_WEIGHTS, FRAUD_SCORE_THRESHOLDS } = require('./constants');

/**
 * computeFraudScore - Aggregates multi-signal fraud scores into a single composite score.
 * Formula: score = GPS(0.30) + Behavior(0.30) + Device(0.20) + Network(0.20)
 *
 * @param {Object} signals - { gps: number, behavior: number, device: number, network: number }
 *   Each value is between 0 (clean) and 1 (highly suspicious).
 * @returns {number} Composite fraud score between 0 and 1
 */
const computeFraudScore = ({ gps = 0, behavior = 0, device = 0, network = 0 }) => {
  const score =
    gps      * FRAUD_SIGNAL_WEIGHTS.GPS +
    behavior * FRAUD_SIGNAL_WEIGHTS.BEHAVIOR +
    device   * FRAUD_SIGNAL_WEIGHTS.DEVICE +
    network  * FRAUD_SIGNAL_WEIGHTS.NETWORK;
  return parseFloat(score.toFixed(4));
};

/**
 * getFraudRiskLabel - Returns a human-readable risk label based on score.
 * @param {number} score
 * @returns {'LOW' | 'MEDIUM' | 'HIGH'}
 */
const getFraudRiskLabel = (score) => {
  if (score <= FRAUD_SCORE_THRESHOLDS.LOW)    return 'LOW';
  if (score <= FRAUD_SCORE_THRESHOLDS.MEDIUM) return 'MEDIUM';
  return 'HIGH';
};

/**
 * isPayoutBlocked - Returns true if the fraud score is HIGH risk.
 * HIGH risk workers are blocked from receiving automatic payouts.
 * @param {number} score
 * @returns {boolean}
 */
const isPayoutBlocked = (score) => getFraudRiskLabel(score) === 'HIGH';

module.exports = { computeFraudScore, getFraudRiskLabel, isPayoutBlocked };
