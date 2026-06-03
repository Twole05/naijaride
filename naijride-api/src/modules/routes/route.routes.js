// src/modules/routes/route.routes.js
const router = require('express').Router();
const ctrl = require('./route.controller');
const { protect, requireAdmin } = require('../../middleware/auth.middleware');

// Public
router.get('/cities', ctrl.getCities);
router.get('/', ctrl.getRoutes);
router.get('/:id', ctrl.getRoute);

// Admin only
router.post('/cities', protect, requireAdmin, ctrl.addCity);
router.post('/', protect, requireAdmin, ctrl.addRoute);

module.exports = router;
