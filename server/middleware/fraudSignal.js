// middleware/fraudSignal.js — Real-time Fraud Signal Injection Middleware

const { computeFraudScore, isPayoutBlocked } = require('../utils/scoreUtils');

/**
 * attachFraudScore — Middleware that computes and attaches a fraud score to req.
 * Uses signals from request headers and body (device, network).
 * GPS and Behavior signals are pulled from the worker's profile in req.user.
 *
 * This does NOT block the request — it enriches it. Use isPayoutBlocked()
 * downstream to make payout decisions.
 */
const attachFraudScore = (req, res, next) => {
  try {
    // GPS: Pull from user's stored GPS score (updated by worker activity)
    const gpsScore      = req.user?.gpsScore      || 0;
    // Behavior: Pull from user's behavioral score
    const behaviorScore = req.user?.behaviorScore  || 0;
    // Device: Check if the request device matches the enrolled device
    const enrolledDevice = req.user?.deviceId;
    const requestDevice  = req.headers['x-device-id'];
    const deviceScore    = enrolledDevice && requestDevice !== enrolledDevice ? 0.8 : 0;
    // Network: Check for VPN/proxy signals from headers
    const isVPN         = req.headers['x-forwarded-for']?.split(',').length > 2;
    const networkScore  = isVPN ? 0.7 : 0;

    req.fraudSignals = { gps: gpsScore, behavior: behaviorScore, device: deviceScore, network: networkScore };
    req.fraudScore   = computeFraudScore(req.fraudSignals);
    req.payoutBlocked = isPayoutBlocked(req.fraudScore);

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { attachFraudScore };
