// src/modules/users/user.routes.js
const router = require('express').Router();
const ctrl = require('./user.controller');
const { protect } = require('../../middleware/auth.middleware');

router.use(protect);

router.get('/me', ctrl.getMe);
router.put('/me', ctrl.updateMe);
router.get('/me/bookings', ctrl.myBookings);

module.exports = router;
