// src/modules/payments/payment.routes.js
const router = require('express').Router();
const ctrl = require('./payment.controller');
const { protect, requireOperator } = require('../../middleware/auth.middleware');

// Paystack webhook (raw body, no auth)
router.post('/webhook', ctrl.webhook);

router.use(protect);

router.post('/initiate', ctrl.initiate);
router.get('/verify/:reference', ctrl.verify);
router.post('/refund', requireOperator, ctrl.refund);

module.exports = router;
