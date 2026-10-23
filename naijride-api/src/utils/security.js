// src/utils/security.js
const crypto = require('crypto');
const logger = require('../config/logger');

/**
 * Generate a secure random token
 */
function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Hash a token for storage
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Verify a token against its hash
 */
function verifyToken(token, hash) {
  const tokenHash = hashToken(token);
  return crypto.timingSafeEqual(
    Buffer.from(tokenHash),
    Buffer.from(hash)
  );
}

/**
 * Generate CSRF token
 */
function generateCsrfToken() {
  return generateSecureToken(32);
}

/**
 * Rate limit key generator based on user ID + endpoint
 */
function getRateLimitKey(userId, endpoint) {
  return `ratelimit:${userId}:${endpoint}`;
}

/**
 * Device fingerprint from request
 */
function getDeviceFingerprint(req) {
  const components = [
    req.headers['user-agent'] || '',
    req.ip || req.connection.remoteAddress,
    req.headers['accept-language'] || '',
    req.headers['accept-encoding'] || '',
  ];
  
  return crypto
    .createHash('sha256')
    .update(components.join('|'))
    .digest('hex');
}

/**
 * Log security event
 */
function logSecurityEvent(event, details) {
  logger.warn({
    event,
    timestamp: new Date().toISOString(),
    ...details,
  });
}

/**
 * Sanitize user input - remove common XSS vectors
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .trim();
}

/**
 * Validate strong password
 */
function isStrongPassword(password) {
  if (!password || password.length < 12) return false;
  
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const specialCharacters = "!@#$%^&*()_+-=[]{};':\"\\|,.<>/?";
  const hasSpecialChar = [...password].some((character) => specialCharacters.includes(character));
  
  return hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
}

/**
 * Generate security questions for account recovery
 */
function getSecurityQuestions() {
  return [
    'What is your favorite book?',
    'What was your first pet\'s name?',
    'What city were you born in?',
    'What is your mother\'s maiden name?',
    'What was the name of your first school?',
    'What is your favorite movie?',
    'What was your first job?',
    'What is your favorite sport?',
  ];
}

module.exports = {
  generateSecureToken,
  hashToken,
  verifyToken,
  generateCsrfToken,
  getRateLimitKey,
  getDeviceFingerprint,
  logSecurityEvent,
  sanitizeInput,
  isStrongPassword,
  getSecurityQuestions,
};
