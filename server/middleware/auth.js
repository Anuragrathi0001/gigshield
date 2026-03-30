// server/middleware/auth.js — JWT Authentication & Role Guard Middleware

const jwt = require('jsonwebtoken');

/**
 * verifyToken — Extracts and validates the JWT from the Authorization header.
 *
 * Expected header format: "Authorization: Bearer <token>"
 * On success, attaches decoded payload to req.user: { userId, phone, role }
 * On failure, returns 401.
 */
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];

    // Header must exist and start with "Bearer "
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Authorization header must be: Bearer <token>',
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify against JWT_SECRET from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach only the fields controllers need
    req.user = {
      userId: decoded.userId,
      phone:  decoded.phone,
      role:   decoded.role,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

/**
 * isAdmin — Role guard: allows only requests where req.user.role === 'admin'.
 * Must be used AFTER verifyToken in the middleware chain.
 *
 * Example usage: router.get('/stats', verifyToken, isAdmin, controller)
 */
const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.',
    });
  }
  next();
};

module.exports = { verifyToken, isAdmin };
