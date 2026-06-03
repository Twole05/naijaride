// src/modules/operators/operator.routes.js
const router = require('express').Router();
const ctrl = require('./operator.controller');
const { protect, requireOperator } = require('../../middleware/auth.middleware');

router.use(protect);

// Any authenticated user can apply to become an operator
router.post('/onboard', ctrl.onboard);

// Operator-only routes
router.get('/me', requireOperator, ctrl.getMe);
router.put('/me', requireOperator, ctrl.updateMe);
router.get('/dashboard', requireOperator, ctrl.dashboard);

// Fleet
router.get('/fleet', requireOperator, ctrl.getFleet);
router.post('/fleet', requireOperator, ctrl.addBus);
router.patch('/fleet/:busId', requireOperator, ctrl.updateBus);

// Drivers
router.get('/drivers', requireOperator, ctrl.getDrivers);
router.post('/drivers', requireOperator, ctrl.addDriver);

module.exports = router;
