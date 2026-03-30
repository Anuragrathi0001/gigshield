// server/routes/claim.js — GigShield Claim/Payout Routes
// All routes require JWT authentication.

const express = require('express');
const router  = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getWorkerClaims,
  getClaimById,
  submitAppeal,
} = require('../controllers/claimController');

/**
 * GET /api/claims/my-claims
 * Returns all claims for the authenticated worker, newest first.
 * Populated with policyId (tier, premium, caps) and triggerId (type, threshold).
 */
router.get('/my-claims', verifyToken, getWorkerClaims);

/**
 * GET /api/claims/:id
 * Returns full detail for a single claim.
 * Workers can only access their own claims (403 if mismatch).
 */
router.get('/:id', verifyToken, getClaimById);

/**
 * POST /api/claims/:id/appeal
 * Body: { appealNote: string (min 10 chars) }
 * Allowed only for claims with status='rejected'.
 * Changes status to 'under_review' and logs to AuditLog.
 */
router.post('/:id/appeal', verifyToken, submitAppeal);

module.exports = router;
