// src/modules/payments/payment.controller.js
const paymentService = require('./payment.service');
const { success } = require('../../utils/response');

async function initiate(req, res, next) {
  try {
    const result = await paymentService.initiatePayment(req.user.id, req.body.bookingId);
    success(res, result, 'Payment initiated');
  } catch (err) { next(err); }
}

async function verify(req, res, next) {
  try {
    const result = await paymentService.verifyPayment(req.params.reference);
    success(res, result);
  } catch (err) { next(err); }
}

async function webhook(req, res, next) {
  try {
    const signature = req.headers['x-paystack-signature'];
    // req.body is a Buffer when express.raw() is used for this route
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : JSON.stringify(req.body);
    await paymentService.handleWebhook(rawBody, signature);
    res.sendStatus(200);
  } catch (err) { next(err); }
}

async function refund(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const result = await paymentService.initiateRefund(req.body.bookingId, operator.id);
    success(res, result, 'Refund initiated');
  } catch (err) { next(err); }
}

module.exports = { initiate, verify, webhook, refund };
