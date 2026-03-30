// server/routes/zone.js — Zone Routes
// GET  /api/zone   → All active zones (public)
// POST /api/zone   → Create zone (admin only)

const express  = require('express');
const router   = express.Router();
const Zone     = require('../models/Zone');
const { verifyToken, isAdmin } = require('../middleware/auth');

/** GET /api/zone — Returns all active zones */
router.get('/', async (req, res, next) => {
  try {
    const zones = await Zone.find({ isActive: true });
    res.json({ success: true, zones });
  } catch (err) { next(err); }
});

/** POST /api/zone — Admin: create a new zone */
router.post('/', verifyToken, isAdmin, async (req, res, next) => {
  try {
    const zone = await Zone.create(req.body);
    res.status(201).json({ success: true, zone });
  } catch (err) { next(err); }
});

module.exports = router;
