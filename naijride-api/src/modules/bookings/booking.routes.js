// src/modules/bookings/booking.routes.js
const router = require('express').Router();
const ctrl = require('./booking.controller');
const { protect, requireOperator } = require('../../middleware/auth.middleware');

router.use(protect);

router.post('/', ctrl.create);
// Operator: get passenger manifest for a trip - specific routes must come before generic /:id
router.get('/trips/:tripId/passengers', requireOperator, ctrl.tripPassengers);
router.get('/:id', ctrl.getOne);
router.delete('/:id', ctrl.cancel);

module.exports = router;
