// server/controllers/adminController.js — GigShield Admin Panel APIs
// All routes require verifyToken + isAdmin middleware.

const Policy        = require('../models/Policy');
const Claim         = require('../models/Claim');
const User          = require('../models/User');
const Zone          = require('../models/Zone');
const Trigger       = require('../models/Trigger');
const AuditLog      = require('../models/AuditLog');
const payoutService = require('../services/payoutService');
const { runMonitoringCycle } = require('../jobs/disruptionMonitor');

// ─── Helper: Get current week boundaries (Mon 00:00 → Sun 23:59) ─────────────
const getCurrentWeekBounds = () => {
  const now   = new Date();
  const day   = now.getDay(); // 0=Sun, 1=Mon...
  const diff  = now.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(now.setDate(diff));
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { weekStart: start, weekEnd: end };
};

// ─── getDashboard ─────────────────────────────────────────────────────────────

/**
 * getDashboard — Returns aggregated platform statistics for the admin overview.
 *
 * GET /api/admin/dashboard
 */
const getDashboard = async (req, res) => {
  try {
    const now = new Date();
    const { weekStart, weekEnd } = getCurrentWeekBounds();

    // Total active policies
    const totalActivePolicies = await Policy.countDocuments({
      status:  'active',
      weekEnd: { $gte: now },
    });

    // This week's paid payouts — sum of payoutAmount
    const payoutAgg = await Claim.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: weekStart, $lte: weekEnd } } },
      { $group: { _id: null, total: { $sum: '$payoutAmount' } } },
    ]);
    const totalPayoutsThisWeek = payoutAgg[0]?.total || 0;

    // This week's premiums collected — sum of policy.premium
    const premiumAgg = await Policy.aggregate([
      { $match: { createdAt: { $gte: weekStart, $lte: weekEnd } } },
      { $group: { _id: null, total: { $sum: '$premium' } } },
    ]);
    const totalPremiumsThisWeek = premiumAgg[0]?.total || 0;

    // Loss ratio
    const lossRatio = totalPremiumsThisWeek > 0
      ? ((totalPayoutsThisWeek / totalPremiumsThisWeek) * 100).toFixed(2) + '%'
      : '0.00%';

    // Claims grouped by trigger type (join with trigger)
    const claimsByType = await Claim.aggregate([
      { $lookup: { from: 'triggers', localField: 'triggerId', foreignField: '_id', as: 'trigger' } },
      { $unwind: { path: '$trigger', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$trigger.type', count: { $sum: 1 }, totalPayout: { $sum: '$payoutAmount' } } },
      { $sort: { count: -1 } },
    ]);

    // Fraud queue count
    const fraudQueue = await Claim.countDocuments({ status: 'under_review' });

    // Active policies grouped by tier
    const activePoliciesByTier = await Policy.aggregate([
      { $match: { status: 'active', weekEnd: { $gte: now } } },
      { $group: { _id: '$tier', count: { $sum: 1 } } },
    ]);

    // Active policies grouped by worker city (join with user)
    const activePoliciesByCity = await Policy.aggregate([
      { $match: { status: 'active', weekEnd: { $gte: now } } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'worker' } },
      { $unwind: '$worker' },
      { $group: { _id: '$worker.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalActivePolicies,
        totalPayoutsThisWeek,
        totalPremiumsThisWeek,
        lossRatio,
        fraudQueue,
        claimsByType,
        activePoliciesByTier,
        activePoliciesByCity,
      },
    });
  } catch (err) {
    console.error(`❌ [getDashboard] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Dashboard data fetch failed.' });
  }
};

// ─── getFraudQueue ────────────────────────────────────────────────────────────

/**
 * getFraudQueue — Returns all claims under review, sorted by fraudScore DESC.
 *
 * GET /api/admin/fraud-queue
 */
const getFraudQueue = async (req, res) => {
  try {
    const claims = await Claim.find({ status: 'under_review' })
      .sort({ fraudScore: -1 })
      .populate('userId',   'name phone city riskScore fraudFlags platform')
      .populate('policyId', 'tier premium weekStart weekEnd benefitCap')
      .populate('triggerId','type threshold detectedAt');

    return res.status(200).json({
      success: true,
      count:   claims.length,
      claims,
    });
  } catch (err) {
    console.error(`❌ [getFraudQueue] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to fetch fraud queue.' });
  }
};

// ─── reviewClaim ─────────────────────────────────────────────────────────────

/**
 * reviewClaim — Admin approves or rejects a claim from the fraud queue.
 *
 * PUT /api/admin/claims/:id/review
 * Body: { decision: 'approved' | 'rejected', reviewNote: string }
 */
const reviewClaim = async (req, res) => {
  try {
    const { decision, reviewNote } = req.body;
    const claimId = req.params.id;

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'decision must be approved or rejected.' });
    }

    const claim = await Claim.findById(claimId).populate('userId').populate('policyId');
    if (!claim) return res.status(404).json({ success: false, message: 'Claim not found.' });

    const worker = claim.userId;
    const policy = claim.policyId;

    // ── Process decision ──
    if (decision === 'approved') {
      try {
        await payoutService.initiateWorkerPayout(claim, worker, policy);
      } catch (payErr) {
        console.warn(`⚠️ Payout initiation failed: ${payErr.message}`);
      }
      claim.status = 'paid';
    } else {
      claim.status = 'rejected';
      // Increment fraud flags on the worker
      await User.findByIdAndUpdate(worker._id, { $inc: { fraudFlags: 1 } });
    }

    claim.reviewNote  = reviewNote || '';
    claim.reviewedBy  = req.user.phone;
    await claim.save();

    // Audit log
    await AuditLog.create({
      entityType: 'Claim',
      entityId:   claim._id.toString(),
      action:     `CLAIM_${decision.toUpperCase()}_BY_ADMIN`,
      actor:      req.user.phone,
      meta:       { decision, reviewNote, fraudScore: claim.fraudScore },
    });

    return res.status(200).json({ success: true, message: `Claim ${decision}.`, claim });
  } catch (err) {
    console.error(`❌ [reviewClaim] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Claim review failed.' });
  }
};

// ─── getZones ─────────────────────────────────────────────────────────────────

/**
 * getZones — Returns all zones with active policy counts.
 *
 * GET /api/admin/zones
 */
const getZones = async (req, res) => {
  try {
    const now = new Date();
    const zones = await Zone.find({});

    // For each zone, count active policies
    const zonesWithCounts = await Promise.all(zones.map(async (zone) => {
      // Find workers in this zone, then count their active policies
      const workers    = await User.find({ zoneId: zone._id, isActive: true }, '_id');
      const workerIds  = workers.map((w) => w._id);
      const policyCount = await Policy.countDocuments({
        userId:  { $in: workerIds },
        status:  'active',
        weekEnd: { $gte: now },
      });
      return { ...zone.toObject(), activePolicyCount: policyCount };
    }));

    return res.status(200).json({ success: true, zones: zonesWithCounts });
  } catch (err) {
    console.error(`❌ [getZones] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to fetch zones.' });
  }
};

// ─── updateZoneThresholds ─────────────────────────────────────────────────────

/**
 * updateZoneThresholds — Admin updates parametric trigger thresholds for a zone.
 *
 * PUT /api/admin/zones/:id/thresholds
 * Body: { rainMmPerHr?, heatCelsius?, aqiSevere? }
 */
const updateZoneThresholds = async (req, res) => {
  try {
    const { rainMmPerHr, heatCelsius, aqiSevere } = req.body;
    const zone = await Zone.findById(req.params.id);

    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found.' });

    const prev = { ...zone.triggerThresholds.toObject?.() || zone.triggerThresholds };

    if (rainMmPerHr !== undefined) zone.triggerThresholds.rainMmPerHr = rainMmPerHr;
    if (heatCelsius  !== undefined) zone.triggerThresholds.heatCelsius  = heatCelsius;
    if (aqiSevere    !== undefined) zone.triggerThresholds.aqiSevere    = aqiSevere;

    await zone.save();

    await AuditLog.create({
      entityType: 'Zone',
      entityId:   zone._id.toString(),
      action:     'ZONE_THRESHOLDS_UPDATED',
      actor:      req.user.phone,
      meta:       { before: prev, after: zone.triggerThresholds },
    });

    return res.status(200).json({ success: true, message: 'Thresholds updated.', zone });
  } catch (err) {
    console.error(`❌ [updateZoneThresholds] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to update thresholds.' });
  }
};

// ─── getPredictiveAnalytics ───────────────────────────────────────────────────

/**
 * getPredictiveAnalytics — Returns mock AI forecast data based on zone riskScores.
 *
 * GET /api/admin/analytics/predictive
 */
const getPredictiveAnalytics = async (req, res) => {
  try {
    const zones = await Zone.find({ isActive: true });

    // Mock: probability = zone.riskScore * 1.2, capped at 99
    const nextWeekRiskForecast = zones.map((zone) => {
      const prob       = Math.min(99, Math.round(zone.riskScore * 1.2));
      const primaryRisk =
        zone.avgAQI > 300 ? 'aqi' :
        zone.floodHistory > 2 ? 'rain' :
        zone.riskScore > 70 ? 'heat' : 'rain';

      return {
        zoneId:                      zone._id,
        zoneName:                    zone.name,
        city:                        zone.city,
        predictedDisruptionProbability: prob,
        primaryRisk,
      };
    });

    // Estimate based on active policies count × risk probability
    const activePolicies = await Policy.countDocuments({ status: 'active', weekEnd: { $gte: new Date() } });
    const avgProb = nextWeekRiskForecast.reduce((s, z) => s + z.predictedDisruptionProbability, 0)
      / (nextWeekRiskForecast.length || 1);

    const estimatedClaimsNextWeek  = Math.round(activePolicies * (avgProb / 100));
    const estimatedPayoutNextWeek  = Math.round(estimatedClaimsNextWeek * 350); // ~₹350 avg payout

    return res.status(200).json({
      success: true,
      analytics: {
        nextWeekRiskForecast,
        estimatedClaimsNextWeek,
        estimatedPayoutNextWeek,
        note: 'Predictive data based on zone risk scores × 1.2 simulation factor.',
      },
    });
  } catch (err) {
    console.error(`❌ [getPredictiveAnalytics] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Predictive analytics failed.' });
  }
};

// ─── simulateDisruption ───────────────────────────────────────────────────────

/**
 * simulateDisruption — DEMO ENDPOINT: Manually fires the disruption engine
 * for a specific zone + trigger type instantly (no cron wait).
 *
 * POST /api/admin/simulate-disruption
 * Body: { zoneId: string, triggerType: 'heavy_rain'|'extreme_heat'|'severe_aqi'|... }
 */
const simulateDisruption = async (req, res) => {
  try {
    const { zoneId, triggerType } = req.body;

    if (!zoneId || !triggerType) {
      return res.status(400).json({ success: false, message: 'zoneId and triggerType are required.' });
    }

    const zone = await Zone.findById(zoneId);
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found.' });

    const validTypes = ['heavy_rain', 'extreme_heat', 'flood', 'severe_aqi', 'curfew', 'platform_outage'];
    if (!validTypes.includes(triggerType)) {
      return res.status(400).json({ success: false, message: `Invalid triggerType. Valid: ${validTypes.join(', ')}` });
    }

    // Log demo trigger audit
    await AuditLog.create({
      entityType: 'Trigger',
      entityId:   zoneId,
      action:     'DISRUPTION_SIMULATED',
      actor:      req.user.phone,
      meta:       { zoneId, triggerType },
    });

    // Import and call the zone processor directly
    const { runMonitoringCycle } = require('../jobs/disruptionMonitor');

    // Override zone thresholds temporarily so the trigger fires
    const originalThresholds = zone.triggerThresholds.toObject?.() || { ...zone.triggerThresholds };
    zone.triggerThresholds = { rainMmPerHr: 0, heatCelsius: 0, aqiSevere: 0 };

    // Count before
    const claimsBefore   = await Claim.countDocuments({ triggerId: { $exists: true } });
    const triggersBefore = await Trigger.countDocuments({});

    // Run a targeted cycle — in production, would call processZone directly
    // For demo simplicity: create trigger + claim manually
    const trigger = await Trigger.create({
      zoneId:       zone._id,
      type:         triggerType,
      threshold:    'SIMULATED',
      dataSnapshot: { source: 'admin-simulation', simulatedBy: req.user.phone },
      status:       'validated',
      detectedAt:   new Date(),
      validatedAt:  new Date(),
    });

    // Find affected active policies in this zone
    const now = new Date();
    const workers        = await User.find({ zoneId: zone._id, isActive: true });
    const workerIds      = workers.map((w) => w._id);
    const activePolicies = await Policy.find({
      userId:    { $in: workerIds },
      status:    'active',
      weekStart: { $lte: now },
      weekEnd:   { $gte: now },
    }).populate('userId');

    let claimsCreated    = 0;
    let payoutsInitiated = 0;
    let flaggedClaims    = 0;
    const affectedPolicies = [];

    for (const policy of activePolicies) {
      const worker      = policy.userId;
      const dailyIncome = (worker.avgWeeklyIncome || 500) / 7;
      const payout      = Math.min((3 / 8) * dailyIncome, policy.benefitCap);

      const fraudService = require('../services/fraudService');
      const partialClaim = { createdAt: new Date(), userId: worker._id, policyId: policy._id, triggerId: trigger._id };
      const fraudResult  = await fraudService.calculateFraudScore(partialClaim, worker, trigger);

      const status =
        fraudResult.recommendation === 'approve' ? 'approved' :
        fraudResult.recommendation === 'review'  ? 'under_review' : 'rejected';

      const claim = await Claim.create({
        policyId:     policy._id,
        userId:       worker._id,
        triggerId:    trigger._id,
        hoursLost:    3,
        payoutAmount: payout,
        fraudScore:   fraudResult.totalScore,
        fraudSignals: fraudResult.signals,
        status,
      });

      claimsCreated++;
      affectedPolicies.push(policy._id);

      if (status === 'approved') {
        try { await payoutService.initiateWorkerPayout(claim, worker, policy); payoutsInitiated++; }
        catch (_) { /* payout service logs its own errors */ }
      } else {
        flaggedClaims++;
      }
    }

    await Trigger.findByIdAndUpdate(trigger._id, { affectedPolicies });

    return res.status(200).json({
      success: true,
      message: `Disruption simulated for zone "${zone.name}" — ${triggerType}`,
      summary: {
        triggerId:         trigger._id,
        zone:              zone.name,
        triggerType,
        affectedPolicies:  affectedPolicies.length,
        claimsCreated,
        payoutsInitiated,
        flaggedClaims,
      },
    });
  } catch (err) {
    console.error(`❌ [simulateDisruption] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Simulation failed: ' + err.message });
  }
};

module.exports = {
  getDashboard,
  getFraudQueue,
  reviewClaim,
  getZones,
  updateZoneThresholds,
  getPredictiveAnalytics,
  simulateDisruption,
};
