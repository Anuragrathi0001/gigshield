// controllers/claim.js — Payout Claim Controller

const Claim = require('../models/Claim');

/**
 * getMyPayouts — Returns all payout claims for the authenticated worker.
 * GET /api/claim/my
 */
const getMyPayouts = async (req, res, next) => {
  try {
    const claims = await Claim.find({ worker: req.user._id })
      .populate('trigger', 'type detectedAt rawData')
      .populate('policy', 'tier incomeCap')
      .sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (err) { next(err); }
};

/**
 * getPayoutById — Returns a single payout claim by ID.
 * GET /api/claim/:id
 */
const getPayoutById = async (req, res, next) => {
  try {
    const claim = await Claim.findOne({ _id: req.params.id, worker: req.user._id })
      .populate('trigger').populate('policy');
    if (!claim) return res.status(404).json({ success: false, message: 'Claim not found.' });
    res.json({ success: true, claim });
  } catch (err) { next(err); }
};

module.exports = { getMyPayouts, getPayoutById };
