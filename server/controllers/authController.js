// server/controllers/authController.js — OTP-based Phone Authentication
// Workers authenticate via phone + OTP (no email/password).
// OTPs are single-use and expire after 5 minutes.

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─── In-memory OTP Store ─────────────────────────────────────────────────────
// Map<phone, { otp: string, expiresAt: number }>
// Using a Map is sufficient for a single-server deployment.
// For multi-instance, replace with Redis (use ioredis + REDIS_URL from .env).
const otpStore = new Map();

// OTP settings
const OTP_EXPIRY_MS  = 5 * 60 * 1000; // 5 minutes
const OTP_LENGTH     = 6;

/**
 * generateOTP — Creates a random 6-digit numeric OTP string.
 * @returns {string} e.g., "482931"
 */
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * signJWT — Signs a JWT with the standard GigShield payload.
 * @param {{ userId: string, phone: string, role: string }} payload
 * @param {{ expiresIn?: string }} [options]
 * @returns {string} Signed JWT
 */
const signJWT = (payload, options = {}) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: options.expiresIn || process.env.JWT_EXPIRES_IN || '24h',
  });
};

// ─── Controller: sendOTP ──────────────────────────────────────────────────────

/**
 * sendOTP — Accepts a phone number, generates a 6-digit OTP,
 * stores it in-memory with a 5-minute TTL, and logs it to console (mock SMS).
 *
 * POST /api/auth/send-otp
 * Body: { phone: "9876543210" }
 */
const sendOTP = (req, res) => {
  const { phone } = req.body;

  if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({
      success: false,
      message: 'Valid 10-digit Indian mobile number is required.',
    });
  }

  const otp       = generateOTP();
  const expiresAt = Date.now() + OTP_EXPIRY_MS;

  // Overwrite any existing OTP for this phone (prevent spam)
  otpStore.set(phone, { otp, expiresAt });

  // Auto-delete from store after TTL (memory hygiene)
  setTimeout(() => {
    const entry = otpStore.get(phone);
    if (entry && entry.expiresAt === expiresAt) {
      otpStore.delete(phone);
    }
  }, OTP_EXPIRY_MS);

  // 📱 Mock SMS — In production, replace with Twilio:
  // await notificationService.sendSMS(phone, `Your GigShield OTP is: ${otp}`)
  console.log(`📱 [OTP] Phone: ${phone} | OTP: ${otp} | Expires: ${new Date(expiresAt).toISOString()}`);

  return res.status(200).json({
    success: true,
    message: 'OTP sent successfully.',
    // DEV ONLY: remove `otp` from response in production
    ...(process.env.NODE_ENV === 'development' && { otp }),
  });
};

// ─── Controller: verifyOTP ────────────────────────────────────────────────────

/**
 * verifyOTP — Validates phone + OTP combination.
 *
 * Flow:
 *   1. Check OTP validity (exists, not expired).
 *   2. Delete OTP immediately (single-use).
 *   3. Look up User by phone.
 *      → If user exists: return full JWT (userId, phone, role).
 *      → If new user: return { newUser: true, phone } with a short-lived
 *        temp token (15 minutes) so they can complete registration.
 *
 * POST /api/auth/verify-otp
 * Body: { phone: "9876543210", otp: "482931" }
 */
const verifyOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Phone and OTP are required.' });
    }

    // ── Step 1: Validate OTP ──
    const stored = otpStore.get(phone);

    if (!stored) {
      return res.status(400).json({ success: false, message: 'OTP not found. Please request a new OTP.' });
    }

    if (Date.now() > stored.expiresAt) {
      otpStore.delete(phone);
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
    }

    if (stored.otp !== otp.toString()) {
      return res.status(400).json({ success: false, message: 'Incorrect OTP. Please try again.' });
    }

    // ── Step 2: Delete OTP (single-use) ──
    otpStore.delete(phone);

    // ── Step 3: Check if user exists ──
    const existingUser = await User.findOne({ phone }).populate('zoneId', 'name city riskScore');

    if (existingUser) {
      // Determine role — admin phone gets admin JWT
      const ADMIN_PHONE = process.env.ADMIN_PHONE || '9999999999';
      const role = (existingUser.phone === ADMIN_PHONE) ? 'admin' : 'worker';

      const token = signJWT({
        userId: existingUser._id.toString(),
        phone:  existingUser.phone,
        role,
      });

      return res.status(200).json({
        success:  true,
        newUser:  false,
        token,
        role,
        worker:   existingUser,
      });
    }

    // New worker — issue short-lived temp token for registration step
    const tempToken = signJWT(
      { phone, role: 'temp' },
      { expiresIn: '15m' }
    );

    return res.status(200).json({
      success:   true,
      newUser:   true,
      phone,
      tempToken, // Use this in the /api/workers/register call
      message:   'Phone verified. Please complete registration.',
    });
  } catch (err) {
    console.error(`❌ [verifyOTP] ${err.message}`);
    return res.status(500).json({ success: false, message: 'Server error during OTP verification.' });
  }
};

module.exports = { sendOTP, verifyOTP };
