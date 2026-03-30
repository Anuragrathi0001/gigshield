const { body, validationResult } = require('express-validator');
const { TIER_CONFIG } = require('../utils/constants');

// Generic validation reporter
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// Auth
const authValidator = [
  body('phone').isString().matches(/^\d{10}$/).withMessage('Valid 10-digit phone number is required'),
  validate
];

const verifyOtpValidator = [
  body('phone').isString().matches(/^\d{10}$/).withMessage('Valid 10-digit phone number is required'),
  body('otp').isString().isLength({ min: 6, max: 6 }).withMessage('6-digit OTP is required'),
  validate
];

// Worker
const registerValidator = [
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  body('zoneId').isMongoId().withMessage('Valid Zone ID is required'),
  body('platform').isString().trim().notEmpty().withMessage('Platform is required'),
  body('upiId').optional({ checkFalsy: true }).isString().matches(/^[\w.-]+@[\w.-]+$/).withMessage('Valid UPI ID format required'),
  body('avgWeeklyIncome').isNumeric().withMessage('Weekly income must be a number'),
  validate
];

const updateProfileValidator = [
  body('upiId').optional({ checkFalsy: true }).isString().matches(/^[\w.-]+@[\w.-]+$/).withMessage('Valid UPI ID format required'),
  body('avgWeeklyIncome').optional().isNumeric(),
  validate
];

// Policy
const policyCreateValidator = [
  body('tier').isIn(Object.keys(TIER_CONFIG)).withMessage(`Tier must be one of: ${Object.keys(TIER_CONFIG).join(', ')}`),
  validate
];

// Admin Claim Review
const adminReviewValidator = [
  body('decision').isIn(['approve', 'reject']).withMessage('Decision must be approve or reject'),
  body('reviewNote').optional().isString().trim(),
  validate
];

module.exports = {
  authValidator,
  verifyOtpValidator,
  registerValidator,
  updateProfileValidator,
  policyCreateValidator,
  adminReviewValidator,
};
