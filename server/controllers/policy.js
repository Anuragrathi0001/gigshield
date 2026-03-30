// controllers/policy.js — Policy Management Controller

const Policy  = require('../models/Policy');
const { getPremiumDetails, getAllTiers, calculatePolicyEndDate } = require('../services/premiumService');

/**
 * getTiers — Returns all available premium tiers.
 * GET /api/policy/tiers
 */
const getTiers = async (req, res, next) => {
  try {
    res.json({ success: true, tiers: getAllTiers() });
  } catch (err) { next(err); }
};

/**
 * purchasePolicy — Creates a new weekly income insurance policy for a worker.
 * POST /api/policy/purchase
 */
const purchasePolicy = async (req, res, next) => {
  try {
    const { tier, zoneId } = req.body;
    getPremiumDetails(tier); // Validates tier

    const startDate = new Date();
    const endDate   = calculatePolicyEndDate(startDate);

    const policy = await Policy.create({
      worker: req.user._id,
      tier,
      weeklyPremium: 0, // Set by pre-save hook
      incomeCap: 0,     // Set by pre-save hook
      startDate,
      endDate,
      zone: zoneId,
    });

    res.status(201).json({ success: true, policy });
  } catch (err) { next(err); }
};

/**
 * getMyPolicies — Returns all policies for the authenticated worker.
 * GET /api/policy/my
 */
const getMyPolicies = async (req, res, next) => {
  try {
    const policies = await Policy.find({ worker: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, policies });
  } catch (err) { next(err); }
};

module.exports = { getTiers, purchasePolicy, getMyPolicies };
