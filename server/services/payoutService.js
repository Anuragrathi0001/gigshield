// server/services/payoutService.js — GigShield Payout Service
// Handles initiating payouts to workers for approved claims.
// In production: Razorpay Payout API. Currently: logs payout details (mock).

const Claim    = require('../models/Claim');
const AuditLog = require('../models/AuditLog');

/**
 * initiateWorkerPayout — Initiates a payout to a worker for an approved claim.
 *
 * In production: use Razorpay Payout API with worker.upiId.
 * Currently: logs the payout (mock mode) and updates claim status to 'paid'.
 *
 * @param {Object} claim  - Claim document
 * @param {Object} worker - Worker (User) document (must have upiId)
 * @param {Object} policy - Policy document
 * @returns {Object} { success, payoutRef, payoutAmount }
 */
const initiateWorkerPayout = async (claim, worker, policy) => {
  try {
    const payoutAmount = claim.payoutAmount;
    const upiId        = worker.upiId || 'N/A';

    // ── Mock payout reference ──────────────────────────────────────────────
    // In production: call Razorpay Payouts API here
    // const razorpay = require('./razorpayClient');
    // const payout = await razorpay.payouts.create({ ... });
    const payoutRef = `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    console.log(`💸 [payoutService] PAYOUT INITIATED`);
    console.log(`   Worker  : ${worker.name || worker._id}`);
    console.log(`   UPI ID  : ${upiId}`);
    console.log(`   Amount  : ₹${payoutAmount.toFixed(2)}`);
    console.log(`   Ref     : ${payoutRef}`);
    console.log(`   Trigger : ${claim.triggerId}`);

    // Update claim status to paid
    await Claim.findByIdAndUpdate(claim._id, {
      status:    'paid',
      payoutRef,
    });

    // Audit log
    await AuditLog.create({
      entityType: 'Claim',
      entityId:   claim._id.toString(),
      action:     'PAYOUT_INITIATED',
      actor:      'SYSTEM',
      meta:       {
        payoutRef,
        payoutAmount,
        upiId,
        workerId: worker._id,
        policyId: policy._id,
      },
    });

    return { success: true, payoutRef, payoutAmount };
  } catch (err) {
    console.error(`❌ [payoutService] Payout failed for claim ${claim._id}: ${err.message}`);
    throw err;
  }
};

module.exports = { initiateWorkerPayout };
