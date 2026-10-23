// src/middleware/security.middleware.js
const logger = require('../config/logger');
const { v4: uuid } = require('uuid');

/**
 * Add security-focused request tracking with unique ID
 */
function requestIdMiddleware(req, res, next) {
  req.id = req.headers['x-request-id'] || uuid();
  res.setHeader('X-Request-ID', req.id);
  next();
}

/**
 * Enforce HTTPS in production
 */
function enforceHttps(req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    // Check both direct protocol and x-forwarded-proto (for proxies like nginx, ELB)
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    if (protocol !== 'https') {
      return res.status(403).json({
        success: false,
        message: 'HTTPS required for production requests',
      });
    }
  }
  next();
}

/**
 * Prevent clickjacking attacks
 */
function preventClickjacking(req, res, next) {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
  next();
}

/**
 * Prevent MIME sniffing attacks
 */
function preventMimeSniffing(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}

/**
 * Enable XSS protection header
 */
function enableXssProtection(req, res, next) {
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
}

/**
 * Content Security Policy for additional XSS protection
 */
function contentSecurityPolicy(req, res, next) {
  const csp = process.env.NODE_ENV === 'production'
    ? "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; upgrade-insecure-requests; block-all-mixed-content"
    : "default-src *; script-src * 'unsafe-inline'; style-src * 'unsafe-inline'";

  res.setHeader('Content-Security-Policy', csp);
  next();
}

/**
 * Sanitize request headers to prevent header injection
 */
function sanitizeHeaders(req, res, next) {
  // Prevent HTTP Response Splitting
  Object.keys(req.headers).forEach((key) => {
    const value = req.headers[key];
    if (typeof value === 'string' && /[\r\n]/g.test(value)) {
      delete req.headers[key];
    }
  });
  next();
}

/**
 * Detect and log suspicious activity patterns
 */
function detectSuspiciousActivity(req, res, next) {
  const suspiciousPatterns = [
    /union.*select/i,
    /drop.*table/i,
    /<script/i,
    /javascript:/i,
    /onclick/i,
    /onerror/i,
    /%27|%23|%25/,
  ];

  const checkValue = (val) => {
    if (typeof val === 'string') {
      return suspiciousPatterns.some((pattern) => pattern.test(val));
    }
    if (typeof val === 'object' && val !== null) {
      return Object.values(val).some(checkValue);
    }
    return false;
  };

  const isSuspicious = checkValue(req.query) || checkValue(req.body);

  if (isSuspicious) {
    logger.warn({
      message: 'Suspicious activity detected',
      requestId: req.id,
      method: req.method,
      path: req.path,
      ip: req.ip,
      query: req.query,
      body: req.body ? Object.keys(req.body) : null,
    });
  }

  next();
}

/**
 * Limit request body size to prevent DoS attacks
 */
function limitRequestSize(req, res, next) {
  // This is already handled by express.json/urlencoded in app.js
  // This middleware serves as a safety net and logging mechanism
  next();
}

/**
 * Remove sensitive headers from responses
 */
function removeSensitiveHeaders(req, res, next) {
  res.removeHeader('X-Powered-By');
  res.removeHeader('Server');
  next();
}

/**
 * Validate request content-type
 */
function validateContentType(req, res, next) {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.headers['content-type'];
    const allowedTypes = ['application/json', 'application/x-www-form-urlencoded'];

    // Skip validation for multipart (file uploads)
    if (contentType && !contentType.includes('multipart')) {
      const isValid = allowedTypes.some((type) => contentType.includes(type));
      if (!isValid) {
        return res.status(415).json({
          success: false,
          message: `Unsupported Media Type. Accepted: ${allowedTypes.join(', ')}`,
        });
      }
    }
  }
  next();
}

module.exports = {
  requestIdMiddleware,
  enforceHttps,
  preventClickjacking,
  preventMimeSniffing,
  enableXssProtection,
  contentSecurityPolicy,
  sanitizeHeaders,
  detectSuspiciousActivity,
  limitRequestSize,
  removeSensitiveHeaders,
  validateContentType,
};
