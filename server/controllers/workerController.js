// server/controllers/workerController.js — Worker Registration and Profile Management

const jwt             = require('jsonwebtoken');
const User            = require('../models/User');
const Zone            = require('../models/Zone');
const premiumService  = require('../services/premiumService');

// ─── Controller: registerWorker ───────────────────────────────────────────────

/**
 * registerWorker — Creates a new gig worker profile after phone OTP verification.
 *
 * Expects the short-lived temp token (role: 'temp') from verifyOTP in the
 * Authorization header. Extracts phone from the temp token.
 *
 * POST /api/workers/register
 * Headers: Authorization: Bearer <tempToken>
 * Body: {
 *   name, city, zoneId, platform, platformWorkerId,
 *   avgWeeklyIncome, upiId, deviceFingerprint
 * }
 */
const registerWorker = async (req, res) => {
  try {
    // ── Extract phone from temp token ──
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Temp token required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired temp token.' });
    }

    if (decoded.role !== 'temp') {
      return res.status(403).json({ success: false, message: 'Valid temp token required for registration.' });
    }

    const phone = decoded.phone;

    // ── Check for duplicate phone ──
    const exists = await User.findOne({ phone });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Worker with this phone already exists.' });
    }

    // ── Validate zoneId ──
    const {
      name, city, zoneId, platform, platformWorkerId,
      avgWeeklyIncome, upiId, deviceFingerprint,
    } = req.body;

    if (!name || !platform) {
      return res.status(400).json({ success: false, message: 'name and platform are required.' });
    }

    let zone = null;
    if (zoneId) {
      zone = await Zone.findById(zoneId);
      if (!zone) {
        return res.status(400).json({ success: false, message: 'Invalid zoneId.' });
      }
    }

    // ── Calculate initial risk score ──
    const riskScore = await premiumService.calculateRiskScore({ zoneId, platform, avgWeeklyIncome });

    // ── Create worker document ──
    const worker = await User.create({
      phone,
      name,
      city,
      zoneId:           zoneId  || undefined,
      platform,
      platformWorkerId: platformWorkerId || undefined,
      avgWeeklyIncome:  avgWeeklyIncome  || 0,
      upiId:            upiId            || undefined,
      deviceFingerprint: deviceFingerprint || undefined,
      riskScore,
    });

    // Populate zone for response
    await worker.populate('zoneId', 'name city riskScore triggerThresholds');

    // ── Issue full JWT ──
    const token = jwt.sign(
      { userId: worker._id.toString(), phone, role: 'worker' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // ── Fetch premium details to show in registration response ──
    const premiumDetails = premiumService.getTierDetails();

    return res.status(201).json({
      success: true,
      message: 'Worker registered successfully.',
      token,
      worker,
      riskScore,
      premiumOptions: premiumDetails,
    });
  } catch (err) {
    console.error(`❌ [registerWorker] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Registration failed. ' + err.message });
  }
};

// ─── Controller: getWorkerProfile ─────────────────────────────────────────────

/**
 * getWorkerProfile — Returns the authenticated worker's full profile,
 * including populated zone data (name, city, riskScore, thresholds).
 *
 * GET /api/workers/profile
 * Headers: Authorization: Bearer <token>
 */
const getWorkerProfile = async (req, res) => {
  try {
    const worker = await User.findById(req.user.userId)
      .populate('zoneId', 'name city riskScore floodHistory avgAQI triggerThresholds');

    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found.' });
    }

    // Fetch premium options adjusted for this worker's risk and zone
    const zone            = worker.zoneId; // Already populated
    const tierDetails     = premiumService.getTierDetails();
    const adjustedPremiums = tierDetails.map((t) =>
      premiumService.calculateWeeklyPremium(t.tier, worker.riskScore, zone)
    );

    return res.status(200).json({
      success:          true,
      worker,
      adjustedPremiums, // Personalized premium quotes
    });
  } catch (err) {
    console.error(`❌ [getWorkerProfile] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to fetch profile.' });
  }
};

// ─── Controller: updateWorkerProfile ─────────────────────────────────────────

/**
 * updateWorkerProfile — Allows a worker to update only upiId and avgWeeklyIncome.
 * All other fields are locked (name, phone, platform cannot be changed here).
 *
 * PUT /api/workers/profile
 * Headers: Authorization: Bearer <token>
 * Body: { upiId?: string, avgWeeklyIncome?: number }
 */
const updateWorkerProfile = async (req, res) => {
  try {
    const { upiId, avgWeeklyIncome } = req.body;

    // Only allow specific fields to be updated
    const updates = {};
    if (upiId           !== undefined) updates.upiId           = upiId;
    if (avgWeeklyIncome !== undefined) updates.avgWeeklyIncome = avgWeeklyIncome;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No updatable fields provided. Only upiId and avgWeeklyIncome can be updated.',
      });
    }

    const worker = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('zoneId', 'name city riskScore');

    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      worker,
    });
  } catch (err) {
    console.error(`❌ [updateWorkerProfile] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Profile update failed. ' + err.message });
  }
};

module.exports = { registerWorker, getWorkerProfile, updateWorkerProfile };
