// server/routes/admin.js — GigShield Admin Panel Routes
// ALL routes require verifyToken + isAdmin middleware.

const express = require('express');
const router  = express.Router();
const { verifyToken, isAdmin } = require('../middleware/auth');
const {
  getDashboard,
  getFraudQueue,
  reviewClaim,
  getZones,
  updateZoneThresholds,
  getPredictiveAnalytics,
  simulateDisruption,
} = require('../controllers/adminController');

// Apply auth + admin guard to all routes in this router
router.use(verifyToken, isAdmin);

/**
 * GET /api/admin/dashboard
 * Aggregated KPIs: active policies, payouts, premiums, loss ratio, fraud queue count
 */
router.get('/dashboard', getDashboard);

/**
 * GET /api/admin/fraud-queue
 * All under_review claims sorted by fraudScore DESC, populated with worker + policy + trigger
 */
router.get('/fraud-queue', getFraudQueue);

/**
 * PUT /api/admin/claims/:id/review
 * Body: { decision: 'approved' | 'rejected', reviewNote: string }
 * Approves or rejects a claim from the fraud queue, initiates payout if approved
 */
router.put('/claims/:id/review', reviewClaim);

/**
 * GET /api/admin/zones
 * All zones with riskScore, thresholds, city, and active policy count
 */
router.get('/zones', getZones);

/**
 * PUT /api/admin/zones/:id/thresholds
 * Body: { rainMmPerHr?, heatCelsius?, aqiSevere? }
 * Update parametric trigger thresholds for a zone
 */
router.put('/zones/:id/thresholds', updateZoneThresholds);

/**
 * GET /api/admin/analytics/predictive
 * Mock AI forecast: zone disruption probability, estimated claims & payout next week
 */
router.get('/analytics/predictive', getPredictiveAnalytics);

/**
 * POST /api/admin/simulate-disruption  ← KEY for hackathon demo
 * Body: { zoneId: string, triggerType: string }
 * Instantly fires disruption logic for given zone+type (no cron wait)
 */
router.post('/simulate-disruption', simulateDisruption);

module.exports = router;
