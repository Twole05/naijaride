// src/modules/tracking/tracking.routes.js
const router = require('express').Router();
const ctrl = require('./tracking.controller');
const { protect, requireDriver, requireOperator } = require('../../middleware/auth.middleware');

router.use(protect);

// Driver pushes their GPS location
router.put('/:tripId/location', requireDriver, ctrl.pushLocation);

// Passenger polls current bus location
router.get('/:tripId/location', ctrl.getLocation);

// Operator views full trip history
router.get('/:tripId/history', requireOperator, ctrl.getHistory);

module.exports = router;
