// server/models/AuditLog.js — GigShield Immutable Audit Trail
// Every significant system or admin action is logged here.
// AuditLog entries are NEVER modified after creation (append-only).

const mongoose = require('mongoose');

/**
 * AuditLogSchema — Records system and admin actions for compliance.
 *
 * Example entries:
 *   { entityType: 'Claim',   entityId: '...', action: 'PAYOUT_APPROVED',  actor: 'admin@gs.in' }
 *   { entityType: 'User',    entityId: '...', action: 'FRAUD_FLAGGED',     actor: 'SYSTEM' }
 *   { entityType: 'Trigger', entityId: '...', action: 'TRIGGER_VALIDATED', actor: 'CronJob' }
 *   { entityType: 'Policy',  entityId: '...', action: 'POLICY_SUSPENDED',  actor: 'admin@gs.in' }
 */
const AuditLogSchema = new mongoose.Schema(
  {
    // Type of entity being acted upon (e.g., 'User', 'Claim', 'Policy', 'Trigger')
    entityType: {
      type:     String,
      required: [true, 'entityType is required'],
      trim:     true,
    },

    // MongoDB _id (as string) of the affected document
    entityId: {
      type:     String,
      required: [true, 'entityId is required'],
      trim:     true,
    },

    // Short, uppercase action code (e.g., 'CLAIM_APPROVED', 'FRAUD_FLAGGED')
    action: {
      type:     String,
      required: [true, 'Action is required'],
      trim:     true,
      uppercase: true,
    },

    // Who performed the action: admin email, 'SYSTEM', 'CronJob', etc.
    actor: {
      type:     String,
      required: [true, 'Actor is required'],
      trim:     true,
    },

    // When the action occurred
    timestamp: {
      type:    Date,
      default: Date.now,
    },

    // Free-form metadata — any relevant context (before/after state, IP, etc.)
    meta: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    // No auto-updates — audit logs are immutable
    timestamps: false,
  }
);

/**
 * AuditLog is append-only. The pre-save hook prevents accidental updates.
 */
AuditLogSchema.pre('save', async function () {
  if (!this.isNew) {
    const err = new Error('AuditLog entries cannot be modified after creation.');
    err.statusCode = 403;
    throw err;
  }
});

/**
 * Indexes for efficient admin queries
 */
AuditLogSchema.index({ entityType: 1, entityId: 1 });
AuditLogSchema.index({ actor: 1 });
AuditLogSchema.index({ timestamp: -1 });
AuditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
