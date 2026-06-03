// src/modules/bookings/booking.routes.js
const router = require('express').Router();
const ctrl = require('./booking.controller');
const { protect, requireOperator } = require('../../middleware/auth.middleware');

router.use(protect);

router.post('/', ctrl.create);
router.get('/:id', ctrl.getOne);
router.delete('/:id', ctrl.cancel);

// Operator: get passenger manifest for a trip
router.get('/trips/:tripId/passengers', requireOperator, ctrl.tripPassengers);

module.exports = router;
