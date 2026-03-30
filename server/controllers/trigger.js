// controllers/trigger.js — Manual admin trigger controller
const Trigger = require('../models/Trigger');
const { triggerPayoutsForZone } = require('../services/payoutService');

/** GET /api/trigger — List all trigger events */
const listTriggers = async (req, res, next) => {
  try {
    const triggers = await Trigger.find().populate('zone', 'name city').sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, triggers });
  } catch (err) { next(err); }
};

/** POST /api/trigger/manual — Admin: manually fire a trigger for a zone */
const manualTrigger = async (req, res, next) => {
  try {
    const { type, zoneId, rawData } = req.body;
    const trigger = await Trigger.create({ type, zone: zoneId, rawData, isActive: true });
    const result  = await triggerPayoutsForZone(trigger);
    res.status(201).json({ success: true, trigger, payouts: result });
  } catch (err) { next(err); }
};

module.exports = { listTriggers, manualTrigger };
