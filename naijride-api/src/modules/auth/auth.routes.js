// src/modules/auth/auth.routes.js
const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('./auth.controller');
const { protect } = require('../../middleware/auth.middleware');

const phoneRule = body('phone')
  .trim()
  .matches(/^(\+234|0)[789]\d{9}$/)
  .withMessage('Enter a valid Nigerian phone number');

// POST /api/v1/auth/send-otp
router.post('/send-otp', phoneRule, ctrl.sendOtp);

// POST /api/v1/auth/verify-otp
router.post(
  '/verify-otp',
  phoneRule,
  body('code').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  ctrl.verifyOtp
);

// POST /api/v1/auth/refresh
router.post('/refresh', ctrl.refresh);

// POST /api/v1/auth/logout
router.post('/logout', protect, ctrl.logout);

module.exports = router;
