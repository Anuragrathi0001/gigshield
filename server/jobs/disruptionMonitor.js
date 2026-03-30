// server/jobs/disruptionMonitor.js — GigShield Disruption Monitoring Cron Job
//
// Runs every 15 minutes. For each active zone:
//   1. Fetches weather + AQI data
//   2. Evaluates parametric triggers
//   3. Creates Trigger documents (dedup within 2 hours)
//   4. Auto-creates Claims for all affected active policies
//   5. Runs fraud scoring on each claim
//   6. Initiates payouts for approved claims (score <= 30)
//
// Exports startMonitoring() for scheduled cron + runMonitoringCycle() for manual runs.

const cron           = require('node-cron');
const Zone           = require('../models/Zone');
const Policy         = require('../models/Policy');
const Trigger        = require('../models/Trigger');
const Claim          = require('../models/Claim');
const User           = require('../models/User');
const AuditLog       = require('../models/AuditLog');
const weatherService = require('../services/weatherService');
const fraudService   = require('../services/fraudService');
const payoutService  = require('../services/payoutService');

// ─── Threshold Reference Strings ─────────────────────────────────────────────
const THRESHOLD_LABELS = {
  heavy_rain:      '≥20mm/hr',
  extreme_heat:    '≥43°C',
  flood:           'IMD Red Alert',
  severe_aqi:      'AQI≥400',
  curfew:          'Admin-declared',
  platform_outage: '>80% order drop',
};

/**
 * runMonitoringCycle — Core logic for one disruption monitoring pass.
 * Called by the cron job every 15 minutes, and also exported for manual testing.
 */
const runMonitoringCycle = async () => {
  console.log('\n─────────────────────────────────────────────────');
  console.log(`🕐 [DisruptionMonitor] Cycle started: ${new Date().toISOString()}`);

  // Tracking counters for the cycle summary log
  const summary = {
    zonesChecked:    0,
    triggersFired:   0,
    claimsCreated:   0,
    payoutsInitiated: 0,
    claimsFlagged:   0,
  };

  try {
    // ── Step A: Fetch all active zones ────────────────────────────────────────
    const zones = await Zone.find({ isActive: true });
    summary.zonesChecked = zones.length;
    console.log(`📍 [DisruptionMonitor] Monitoring ${zones.length} active zone(s)`);

    for (const zone of zones) {
      try {
        await processZone(zone, summary);
      } catch (zoneErr) {
        console.error(`❌ [DisruptionMonitor] Error processing zone "${zone.name}": ${zoneErr.message}`);
      }
    }
  } catch (err) {
    console.error(`❌ [DisruptionMonitor] Cycle error: ${err.message}`);
  }

  // ── Cycle summary log ─────────────────────────────────────────────────────
  console.log(`\n📊 [DisruptionMonitor] Cycle Summary:`);
  console.log(`   Zones checked:      ${summary.zonesChecked}`);
  console.log(`   Triggers fired:     ${summary.triggersFired}`);
  console.log(`   Claims created:     ${summary.claimsCreated}`);
  console.log(`   Payouts initiated:  ${summary.payoutsInitiated}`);
  console.log(`   Claims flagged:     ${summary.claimsFlagged}`);
  console.log('─────────────────────────────────────────────────\n');

  return summary;
};

/**
 * processZone — Processes a single zone: fetch weather, evaluate triggers,
 * create trigger docs, then generate claims for all active policies.
 *
 * @param {Object} zone    - Zone document
 * @param {Object} summary - Shared summary counter object
 */
const processZone = async (zone, summary) => {
  // ── Step B: Get weather data and evaluate triggers ────────────────────────
  const weatherData  = await weatherService.getWeatherForZone(zone);
  const triggeredTypes = weatherService.evaluateTriggers(weatherData, zone);

  if (triggeredTypes.length === 0) {
    console.log(`✅ [DisruptionMonitor] Zone "${zone.name}": No triggers`);
    return;
  }

  for (const triggerType of triggeredTypes) {
    await processTrigger(zone, triggerType, weatherData, summary);
  }
};

/**
 * processTrigger — For a given zone + trigger type:
 *   - Deduplicates (skip if same type triggered in last 2 hours)
 *   - Creates Trigger document
 *   - Finds all active policies in zone
 *   - Creates Claims with fraud scoring
 *
 * @param {Object} zone        - Zone document
 * @param {string} triggerType - e.g. 'heavy_rain'
 * @param {Object} weatherData - Raw weather data snapshot
 * @param {Object} summary     - Shared summary counter
 */
const processTrigger = async (zone, triggerType, weatherData, summary) => {
  // ── Step C: Dedup check — skip if same trigger already exists in last 2 hours ──
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const existingTrigger = await Trigger.findOne({
    zoneId:     zone._id,
    type:       triggerType,
    detectedAt: { $gte: twoHoursAgo },
    status:     { $in: ['detected', 'validated'] },
  });

  if (existingTrigger) {
    console.log(`⏭️  [DisruptionMonitor] Skipping duplicate: ${triggerType} in "${zone.name}"`);
    return;
  }

  // ── Step D: Create new Trigger document ──────────────────────────────────
  const trigger = await Trigger.create({
    zoneId:       zone._id,
    type:         triggerType,
    threshold:    THRESHOLD_LABELS[triggerType] || '',
    dataSnapshot: weatherData,
    status:       'detected',
    detectedAt:   new Date(),
  });

  summary.triggersFired++;
  console.log(`🚨 [DisruptionMonitor] Trigger CREATED: ${triggerType} | Zone: ${zone.name} | ID: ${trigger._id}`);

  // ── Step E: Find all active policies for workers in this zone ────────────
  const now = new Date();
  const activePolicies = await Policy.find({
    status:    'active',
    weekStart: { $lte: now },
    weekEnd:   { $gte: now },
  }).populate({
    path:  'userId',
    match: { zoneId: zone._id, isActive: true },
  });

  // Filter out policies where userId didn't match the zone (populate returns null)
  const eligiblePolicies = activePolicies.filter((p) => p.userId !== null);
  console.log(`👷 [DisruptionMonitor] ${eligiblePolicies.length} eligible polic(ies) in zone "${zone.name}"`);

  const affectedPolicyIds = [];

  // ── Step F: Create a claim for each eligible policy ─────────────────────
  for (const policy of eligiblePolicies) {
    try {
      const worker = policy.userId; // Populated User document

      // Calculate payout amount
      const hoursLost    = 3; // Default disruption duration
      const dailyIncome  = (worker.avgWeeklyIncome || 0) / 7;
      const rawPayout    = (hoursLost / 8) * dailyIncome;
      const payoutAmount = Math.min(rawPayout, policy.benefitCap);

      // Build a partial claim object for fraud scoring (not saved yet)
      const partialClaim = {
        createdAt: new Date(),
        userId:    worker._id,
        policyId:  policy._id,
        triggerId: trigger._id,
      };

      // Run fraud analysis
      const fraudResult = await fraudService.calculateFraudScore(partialClaim, worker, trigger);

      // Determine claim status based on fraud recommendation
      let claimStatus;
      if (fraudResult.recommendation === 'approve')  claimStatus = 'approved';
      else if (fraudResult.recommendation === 'review') claimStatus = 'under_review';
      else                                              claimStatus = 'rejected';

      // Save the claim document
      const claim = await Claim.create({
        policyId:     policy._id,
        userId:       worker._id,
        triggerId:    trigger._id,
        hoursLost,
        payoutAmount,
        fraudScore:   fraudResult.totalScore,
        fraudSignals: fraudResult.signals,
        status:       claimStatus,
      });

      summary.claimsCreated++;
      affectedPolicyIds.push(policy._id);

      console.log(
        `📋 [DisruptionMonitor] Claim ${claim._id} | Worker: ${worker.name || worker._id} | ` +
        `₹${payoutAmount.toFixed(2)} | Fraud: ${fraudResult.totalScore} | Status: ${claimStatus}`
      );

      // ── Initiate payout for approved claims ──
      if (claimStatus === 'approved') {
        try {
          await payoutService.initiateWorkerPayout(claim, worker, policy);
          summary.payoutsInitiated++;
        } catch (payErr) {
          console.warn(`⚠️  [DisruptionMonitor] Payout failed for claim ${claim._id}: ${payErr.message}`);
        }
      } else if (claimStatus === 'under_review' || claimStatus === 'rejected') {
        summary.claimsFlagged++;
      }

      // ── Audit log every claim creation ──
      await AuditLog.create({
        entityType: 'Claim',
        entityId:   claim._id.toString(),
        action:     `CLAIM_${claimStatus.toUpperCase()}`,
        actor:      'CronJob:DisruptionMonitor',
        meta:       {
          triggerId:    trigger._id,
          fraudScore:   fraudResult.totalScore,
          payoutAmount,
          zoneId:       zone._id,
        },
      });
    } catch (claimErr) {
      console.error(`❌ [DisruptionMonitor] Claim creation failed for policy ${policy._id}: ${claimErr.message}`);
    }
  }

  // ── Update trigger with affected policies + validate it ─────────────────
  await Trigger.findByIdAndUpdate(trigger._id, {
    affectedPolicies: affectedPolicyIds,
    status:           'validated',
    validatedAt:      new Date(),
  });
};

// ─── Exports ──────────────────────────────────────────────────────────────────

/**
 * startMonitoring — Schedules the disruption monitor cron job (every 15 min).
 * Called once at server startup in index.js.
 */
const startMonitoring = () => {
  cron.schedule('*/15 * * * *', async () => {
    await runMonitoringCycle();
  });
  console.log('🕐 DisruptionMonitor started — running every 15 minutes');
};

module.exports = { startMonitoring, runMonitoringCycle };
