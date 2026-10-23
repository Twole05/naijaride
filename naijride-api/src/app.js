// src/app.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const pinoHttp = require('pino-http');
const rateLimit = require('express-rate-limit');
const logger = require('./config/logger');

// Route modules
const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const routeRoutes = require('./modules/routes/route.routes');
const tripRoutes = require('./modules/trips/trip.routes');
const bookingRoutes = require('./modules/bookings/booking.routes');
const paymentRoutes = require('./modules/payments/payment.routes');
const trackingRoutes = require('./modules/tracking/tracking.routes');
const operatorRoutes = require('./modules/operators/operator.routes');
const adminRoutes = require('./modules/admin/admin.routes');
const supportRoutes = require('./modules/support/support.routes');
const rideplansRoutes = require('./modules/rideplans/rideplans.routes');
const hotelsRoutes = require('./modules/hotels/hotels.routes');

const { errorHandler } = require('./middleware/error.middleware');
const { notFound } = require('./middleware/notFound.middleware');
const {
  requestIdMiddleware,
  enforceHttps,
  preventClickjacking,
  preventMimeSniffing,
  enableXssProtection,
  contentSecurityPolicy,
  sanitizeHeaders,
  detectSuspiciousActivity,
  removeSensitiveHeaders,
  validateContentType,
} = require('./middleware/security.middleware');

const app = express();

// ─── Security ──────────────────────────────────────────────────────────────
// Request tracking and ID
app.use(requestIdMiddleware);

// HTTPS enforcement
app.use(enforceHttps);

// Standard security headers via helmet
app.use(helmet({
  contentSecurityPolicy: false, // We handle CSP separately
}));

app.use(cors({
  origin: (origin, cb) => {
    const allowed = (process.env.ALLOWED_ORIGINS || '').split(',');
    if (process.env.NODE_ENV !== 'production' || !origin || allowed.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Additional security headers
app.use(preventClickjacking);
app.use(preventMimeSniffing);
app.use(enableXssProtection);
app.use(contentSecurityPolicy);
app.use(sanitizeHeaders);
app.use(removeSensitiveHeaders);
app.use(validateContentType);
app.use(detectSuspiciousActivity);

// ─── Rate limiting ─────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Too many requests, slow down.' },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skip: (_req) => process.env.NODE_ENV === 'development', // Skip rate limiting in dev
  keyGenerator: (req) => req.ip, // Use IP as the key
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // Max 10 attempts
  message: { success: false, message: 'Too many auth attempts, try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (_req) => process.env.NODE_ENV === 'development',
});

const paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: { success: false, message: 'Too many payment attempts.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (_req) => process.env.NODE_ENV === 'development',
});

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Very strict for sensitive operations
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (_req) => process.env.NODE_ENV === 'development',
});

app.use(globalLimiter);

// ─── Body parsing ──────────────────────────────────────────────────────────
// Raw body needed for Paystack webhook signature verification
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());

// ─── Logging ───────────────────────────────────────────────────────────────
app.use(pinoHttp({ logger }));

// ─── Health check ──────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'naijride-api',
    version: process.env.npm_package_version,
    timestamp: new Date().toISOString(),
  });
});

// ─── Routes ────────────────────────────────────────────────────────────────
const API = '/api/v1';

app.use(`${API}/auth`, authLimiter, authRoutes);
app.use(`${API}/users`, globalLimiter, userRoutes);
app.use(`${API}/routes`, globalLimiter, routeRoutes);
app.use(`${API}/trips`, globalLimiter, tripRoutes);
app.use(`${API}/bookings`, globalLimiter, bookingRoutes);
app.use(`${API}/payments`, paymentLimiter, paymentRoutes);
app.use(`${API}/tracking`, globalLimiter, trackingRoutes);
app.use(`${API}/rideplans`, globalLimiter, rideplansRoutes);
app.use(`${API}/hotels`, globalLimiter, hotelsRoutes);
app.use(`${API}/operators`, strictLimiter, operatorRoutes);
app.use(`${API}/admin`, strictLimiter, adminRoutes);
app.use(`${API}/support`, globalLimiter, supportRoutes);

// ─── Error handling ────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
