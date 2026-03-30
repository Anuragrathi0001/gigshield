// server/routes/auth.js — GigShield Authentication Routes
// POST /api/auth/send-otp   → Request OTP for phone number
// POST /api/auth/verify-otp → Verify OTP, get JWT or temp token

const express    = require('express');
const router     = express.Router();
const { sendOTP, verifyOTP } = require('../controllers/authController');
const { authValidator, verifyOtpValidator } = require('../middleware/validators');

/**
 * POST /api/auth/send-otp
 */
router.post('/send-otp', authValidator, sendOTP);

/**
 * POST /api/auth/verify-otp
 */
router.post('/verify-otp', verifyOtpValidator, verifyOTP);

module.exports = router;
