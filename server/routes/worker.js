// server/routes/worker.js — GigShield Worker Routes
// POST   /api/workers/register → Register new worker (requires temp token)
// GET    /api/workers/profile  → Get worker profile (requires JWT)
// PUT    /api/workers/profile  → Update upiId / avgWeeklyIncome (requires JWT)

const express    = require('express');
const router     = express.Router();
const { verifyToken } = require('../middleware/auth');
const { registerValidator, updateProfileValidator } = require('../middleware/validators');
const {
  registerWorker,
  getWorkerProfile,
  updateWorkerProfile,
} = require('../controllers/workerController');

/**
 * POST /api/workers/register
 */
router.post('/register', registerValidator, registerWorker);

/**
 * GET /api/workers/profile
 */
router.get('/profile', verifyToken, getWorkerProfile);

/**
 * PUT /api/workers/profile
 */
router.put('/profile', verifyToken, updateProfileValidator, updateWorkerProfile);

module.exports = router;
