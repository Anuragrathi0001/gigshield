// server/controllers/claimController.js — GigShield Claim/Payout Controller
// Claims are auto-created by the disruptionMonitor. Workers can:
//   - View their payout history
//   - View a single claim in detail
//   - Appeal a rejected claim (changes status to 'under_review')

const Claim    = require('../models/Claim');
const AuditLog = require('../models/AuditLog');

// ─── getWorkerClaims ──────────────────────────────────────────────────────────

/**
 * getWorkerClaims — Returns all claims for the authenticated worker,
 * sorted newest first, with policy and trigger details populated.
 *
 * GET /api/claims/my-claims
 */
const getWorkerClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .populate('policyId', 'tier premium benefitCap weekStart weekEnd')
      .populate('triggerId', 'type threshold detectedAt zoneId');

    return res.status(200).json({
      success: true,
      count:   claims.length,
      claims,
    });
  } catch (err) {
    console.error(`❌ [getWorkerClaims] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to fetch claims.' });
  }
};

// ─── getClaimById ─────────────────────────────────────────────────────────────

/**
 * getClaimById — Returns full details for a single claim.
 * Workers can only view their own claims.
 *
 * GET /api/claims/:id
 */
const getClaimById = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('policyId', 'tier premium benefitCap weekStart weekEnd')
      .populate('triggerId', 'type threshold detectedAt dataSnapshot zoneId')
      .populate('userId', 'name phone upiId');

    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found.' });
    }

    // Ensure worker only accesses their own claims
    if (claim.userId._id.toString() !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    return res.status(200).json({ success: true, claim });
  } catch (err) {
    console.error(`❌ [getClaimById] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to fetch claim.' });
  }
};

// ─── submitAppeal ─────────────────────────────────────────────────────────────

/**
 * submitAppeal — Allows a worker to appeal a rejected claim.
 *
 * Rules:
 *   - Claim must have status 'rejected'
 *   - One appeal per claim (if appealNote already exists, reject)
 *   - Changes status to 'under_review'
 *   - Sets appealNote and appealedAt
 *   - Logs to AuditLog
 *
 * POST /api/claims/:id/appeal
 * Body: { appealNote: "I was delivering in this zone. Here is my proof..." }
 */
const submitAppeal = async (req, res) => {
  try {
    const { appealNote } = req.body;

    if (!appealNote || appealNote.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Appeal note must be at least 10 characters.',
      });
    }

    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found.' });
    }

    // Ensure worker owns this claim
    if (claim.userId.toString() !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Appeals only allowed on rejected claims
    if (claim.status !== 'rejected') {
      return res.status(400).json({
        success: false,
        message: `Appeals can only be submitted for rejected claims. Current status: ${claim.status}`,
      });
    }

    // Prevent duplicate appeals
    if (claim.appealNote) {
      return res.status(400).json({
        success: false,
        message: 'An appeal has already been submitted for this claim.',
      });
    }

    // Update claim
    claim.appealNote = appealNote.trim();
    claim.appealedAt = new Date();
    claim.status     = 'under_review';
    await claim.save();

    // Log appeal to audit trail
    await AuditLog.create({
      entityType: 'Claim',
      entityId:   claim._id.toString(),
      action:     'CLAIM_APPEALED',
      actor:      req.user.phone || req.user.userId,
      meta:       { appealNote: appealNote.trim(), previousStatus: 'rejected' },
    });

    return res.status(200).json({
      success: true,
      message: 'Appeal submitted successfully. Our team will review it within 48 hours.',
      claim,
    });
  } catch (err) {
    console.error(`❌ [submitAppeal] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Failed to submit appeal.' });
  }
};

module.exports = { getWorkerClaims, getClaimById, submitAppeal };
