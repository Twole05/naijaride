// src/modules/admin/admin.routes.js
const router = require('express').Router();
const ctrl   = require('./admin.controller');
const { protect, requireAdmin } = require('../../middleware/auth.middleware');

router.use(protect, requireAdmin);

router.get('/stats',            ctrl.stats);
router.get('/revenue',          ctrl.revenue);
router.get('/operators',        ctrl.operators);
router.patch('/operators/:id/verify', ctrl.verifyOperator);
router.get('/users',            ctrl.users);
router.patch('/users/:id/suspend',    ctrl.suspendUser);
router.get('/bookings',         ctrl.bookings);
router.get('/payments',         ctrl.payments);
router.get('/cities',           ctrl.cities);
router.get('/routes',           ctrl.routes);
router.patch('/cities/:id/toggle', ctrl.toggleCity);
router.patch('/routes/:id/toggle', ctrl.toggleRoute);

module.exports = router;
