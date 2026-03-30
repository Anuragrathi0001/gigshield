// server/routes/policy.js — Policy Routes
// GET  /api/policy/tiers       → All tier details (public)
// POST /api/policy/purchase    → Buy a weekly policy (auth required)
// GET  /api/policy/my          → My active/past policies (auth required)

const express = require('express');
const router  = express.Router();
const { verifyToken } = require('../middleware/auth');

// Inline stub controllers — will be replaced when policyController.js is built
const notImplemented = (name) => (req, res) =>
  res.status(501).json({ success: false, message: `${name} not yet implemented.` });

router.get('/tiers',    notImplemented('getTiers'));
router.post('/purchase', verifyToken, notImplemented('purchasePolicy'));
router.get('/my',        verifyToken, notImplemented('getMyPolicies'));

module.exports = router;
