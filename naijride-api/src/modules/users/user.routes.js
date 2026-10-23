// src/modules/users/user.routes.js
const router = require('express').Router();
const { body, query } = require('express-validator');
const ctrl = require('./user.controller');
const { protect } = require('../../middleware/auth.middleware');
const { handleValidationErrors } = require('../../middleware/validation.middleware');

router.use(protect);

router.get('/me', ctrl.getMe);

router.put(
  '/me',
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Invalid email address'),
  body('profilePhoto')
    .optional()
    .isURL().withMessage('Profile photo must be a valid URL'),
  handleValidationErrors,
  ctrl.updateMe
);

router.get(
  '/me/bookings',
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  handleValidationErrors,
  ctrl.myBookings
);

module.exports = router;
