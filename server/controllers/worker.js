// controllers/worker.js — Placeholder for worker profile management
const User = require('../models/User');

/** GET /api/worker/profile */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, worker: user });
  } catch (err) { next(err); }
};

/** PUT /api/worker/profile */
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, platform, deviceId } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name, phone, platform, deviceId }, { new: true }).select('-password');
    res.json({ success: true, worker: user });
  } catch (err) { next(err); }
};

module.exports = { getProfile, updateProfile };
