// src/modules/trips/trip.routes.js
const router = require('express').Router();
const ctrl = require('./trip.controller');
const { protect, requireOperator } = require('../../middleware/auth.middleware');

// Public search
router.get('/search', ctrl.search);
router.get('/:id', ctrl.getTrip);

// Operator only
router.post('/', protect, requireOperator, ctrl.createTrip);
router.patch('/:id/status', protect, requireOperator, ctrl.updateStatus);
router.patch('/:id', protect, requireOperator, ctrl.updateTrip);
router.delete('/:id', protect, requireOperator, ctrl.deleteTrip);
router.get('/', protect, requireOperator, ctrl.myTrips);

module.exports = router;
