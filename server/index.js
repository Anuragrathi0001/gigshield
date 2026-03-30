// server/index.js — GigShield Express Server Entry Point
// Loads env vars, connects MongoDB, wires all routes, starts server.

require('dotenv').config(); // Must be first — loads .env before anything else

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');

const connectDB        = require('./config/db');
const errorHandler     = require('./middleware/errorHandler');
const { apiLimiter }   = require('./middleware/rateLimit');

// ── Route Imports ──────────────────────────────────────────────────────────────
const authRoutes   = require('./routes/auth');
const workerRoutes = require('./routes/worker');
const policyRoutes = require('./routes/policy');
const claimRoutes  = require('./routes/claim');
const adminRoutes  = require('./routes/admin');
const zoneRoutes   = require('./routes/zone');

// ── App Init ───────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 5000;

// ── Connect to MongoDB ─────────────────────────────────────────────────────────
connectDB();

// ── Global Middleware ──────────────────────────────────────────────────────────

// Security headers (XSS, clickjacking, etc.)
app.use(helmet());

// CORS — allow frontend origin (Vite dev server default: 5173, fallback 5174/5175)
app.use(cors({
  origin: [
    process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175'
  ],
  credentials: true,
}));

// HTTP request logging — 'dev' format in development
app.use(morgan('dev'));

// JSON body parsing (required before any route that reads req.body)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global rate limiter — 100 req/15 min per IP across all /api/* routes
app.use('/api', apiLimiter);

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);    // POST /api/auth/send-otp, /verify-otp
app.use('/api/workers', workerRoutes);  // POST /register, GET/PUT /profile
app.use('/api/policy',  policyRoutes);  // Policy purchase and retrieval
app.use('/api/claims',  claimRoutes);   // Payout claim history
app.use('/api/admin',   adminRoutes);   // Admin: stats, fraud queue, audit logs
app.use('/api/zone',    zoneRoutes);    // Zone management

// ── Health Check ───────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    status:    'ok',
    service:   'GigShield API',
    version:   '1.0.0',
    timestamp: new Date().toISOString(),
    env:       process.env.NODE_ENV || 'development',
  });
});

// ── 404 Handler ────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// ── Global Error Handler (must be last middleware) ─────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 GigShield API running on http://localhost:${PORT}`);
  console.log(`📡 Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health\n`);

  // Start disruption monitoring cron job (skip in test env)
  if (process.env.NODE_ENV !== 'test') {
    const { startMonitoring } = require('./jobs/disruptionMonitor');
    startMonitoring();
  }
});

module.exports = app; // Export for testing
