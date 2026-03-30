// controllers/auth.js — Authentication Controller

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * generateToken — Creates a signed JWT for a user.
 * @param {string} id - User MongoDB _id
 * @returns {string} JWT token
 */
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });

/**
 * register — Registers a new gig worker.
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, phone, email, password, platform, deviceId } = req.body;
    const user = await User.create({ name, phone, email, password, platform, deviceId });
    const token = generateToken(user._id);
    res.status(201).json({ success: true, token, user: { id: user._id, name, email, platform } });
  } catch (err) {
    next(err);
  }
};

/**
 * login — Authenticates a gig worker with phone + password.
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    const token = generateToken(user._id);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email, role: user.role } });
  } catch (err) {
    next(err);
  }
};

/**
 * getMe — Returns the currently authenticated user's profile.
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    res.json({ success: true, user: req.user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe };
