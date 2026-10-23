// src/modules/hotels/hotels.routes.js
const router = require('express').Router();
const ctrl = require('./hotels.controller');
const { protect, requireAdmin } = require('../../middleware/auth.middleware');

// Public routes - search and view hotels
router.get('/search', ctrl.search);
router.get('/states', ctrl.getStates);
router.get('/states/:state/cities', ctrl.getCities);
router.get('/state/:state', ctrl.getByState);
router.get('/city/:city', ctrl.getByCity);
router.get('/:id', ctrl.getById);

// Admin only - manage hotels
router.use(protect, requireAdmin);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.deleteHotel);

module.exports = router;
