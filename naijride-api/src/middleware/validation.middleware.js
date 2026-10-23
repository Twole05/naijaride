// src/middleware/validation.middleware.js
const { validationResult } = require('express-validator');
const { AppError } = require('./error.middleware');

/**
 * Middleware to handle validation errors from express-validator
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.param,
      message: err.msg,
    }));
    return next(new AppError(
      `Validation failed: ${formattedErrors.map((e) => `${e.field} - ${e.message}`).join('; ')}`,
      400
    ));
  }
  next();
}

/**
 * Sanitize and validate phone numbers
 */
const sanitizePhoneNumber = (value) => {
  if (!value) return '';
  // Remove all non-digit characters
  const cleaned = value.replace(/\D/g, '');
  // Only allow Nigerian numbers (11 digits) or with country code
  if (!/^234\d{10}$|^\d{11}$/.test(cleaned)) {
    throw new Error('Invalid Nigerian phone number format');
  }
  return cleaned;
};

/**
 * Sanitize and validate email addresses
 */
const sanitizeEmail = (value) => {
  if (!value) return '';
  const email = value.toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error('Invalid email format');
  }
  return email;
};

/**
 * Prevent NoSQL injection by validating object structure
 */
const sanitizeQueryObject = (obj) => {
  if (typeof obj !== 'object' || obj === null) return obj;

  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    // Block queries with $ (NoSQL operators)
    if (typeof key === 'string' && key.startsWith('$')) {
      throw new Error(`Invalid query parameter: ${key}`);
    }
    sanitized[key] = value;
  }
  return sanitized;
};

/**
 * Sanitize string inputs to prevent XSS and injection
 */
const sanitizeString = (value, options = {}) => {
  if (typeof value !== 'string') return value;

  // Allow alphanumeric, spaces, common punctuation, and Unicode letters (for names with accents)
  const { maxLength = 500, allowedChars = /^[\p{L}\p{N}\s\-._@+(),.!?'"/]*$/u } = options;

  // Trim whitespace
  let sanitized = value.trim();

  // Check length
  if (sanitized.length > maxLength) {
    throw new Error(`String exceeds maximum length of ${maxLength}`);
  }

  // Check for dangerous patterns
  if (/<|>|javascript:|onerror|onclick|onload/i.test(sanitized)) {
    throw new Error('String contains potentially dangerous characters');
  }

  // Allow Unicode letters and specific characters for international names
  if (!allowedChars.test(sanitized)) {
    throw new Error('String contains invalid characters');
  }

  return sanitized;
};

module.exports = {
  handleValidationErrors,
  sanitizePhoneNumber,
  sanitizeEmail,
  sanitizeQueryObject,
  sanitizeString,
};
