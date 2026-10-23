// src/modules/auth/auth.routes.js
const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('./auth.controller');
const { protect } = require('../../middleware/auth.middleware');
const { handleValidationErrors } = require('../../middleware/validation.middleware');

const phoneRule = body('phone')
  .trim()
  .notEmpty().withMessage('Phone number is required')
  .matches(/^(\+234|0)[789]\d{9}$/)
  .withMessage('Enter a valid Nigerian phone number');

// POST /api/v1/auth/send-otp
router.post(
  '/send-otp',
  phoneRule,
  handleValidationErrors,
  ctrl.sendOtp
);

// POST /api/v1/auth/verify-otp
router.post(
  '/verify-otp',
  phoneRule,
  body('code')
    .trim()
    .notEmpty().withMessage('OTP code is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must contain only numbers'),
  handleValidationErrors,
  ctrl.verifyOtp
);

// POST /api/v1/auth/refresh
router.post(
  '/refresh',
  body('refreshToken')
    .trim()
    .notEmpty().withMessage('Refresh token is required'),
  handleValidationErrors,
  ctrl.refresh
);

// POST /api/v1/auth/logout
router.post('/logout', protect, handleValidationErrors, ctrl.logout);

module.exports = router;
