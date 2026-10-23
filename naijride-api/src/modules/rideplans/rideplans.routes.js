// src/modules/rideplans/rideplans.routes.js
const router = require('express').Router();
const ctrl = require('./rideplans.controller');
const { protect, requireAdmin } = require('../../middleware/auth.middleware');

// Public routes - get ride plans
router.get('/', ctrl.getAll);
router.get('/type/:type', ctrl.getByType);
router.get('/:id', ctrl.getById);

// Admin only - manage ride plans
router.use(protect, requireAdmin);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.deletePlan);
router.patch('/:id/status', ctrl.toggleStatus);

module.exports = router;
