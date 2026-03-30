// controllers/admin.js — Admin Dashboard Controller

const User     = require('../models/User');
const Claim    = require('../models/Claim');
const Trigger  = require('../models/Trigger');
const AuditLog = require('../models/AuditLog');
const { PAYOUT_STATUS } = require('../utils/constants');

/**
 * getDashboardStats — Returns high-level stats for the admin dashboard.
 * GET /api/admin/stats
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [totalWorkers, activeClaims, pendingClaims, totalTriggers] = await Promise.all([
      User.countDocuments({ role: 'WORKER' }),
      Claim.countDocuments({ status: PAYOUT_STATUS.APPROVED }),
      Claim.countDocuments({ status: PAYOUT_STATUS.PENDING }),
      Trigger.countDocuments({ isActive: true }),
    ]);
    res.json({ success: true, stats: { totalWorkers, activeClaims, pendingClaims, totalTriggers } });
  } catch (err) { next(err); }
};

/**
 * getFraudQueue — Returns workers flagged with HIGH fraud scores.
 * GET /api/admin/fraud-queue
 */
const getFraudQueue = async (req, res, next) => {
  try {
    // High risk: fraudScore > 0.66
    const flagged = await User.find({ fraudScore: { $gt: 0.66 } }).select('-password');
    res.json({ success: true, count: flagged.length, workers: flagged });
  } catch (err) { next(err); }
};

/**
 * getAuditLogs — Returns recent audit log entries.
 * GET /api/admin/audit-logs
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(50)
      .populate('performedBy', 'name email')
      .populate('targetUser', 'name phone');
    res.json({ success: true, logs });
  } catch (err) { next(err); }
};

module.exports = { getDashboardStats, getFraudQueue, getAuditLogs };
