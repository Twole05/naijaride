const router = require('express').Router();
const ctrl   = require('./support.controller');
const { protect, requireRoles } = require('../../middleware/auth.middleware');
const requireSupport = requireRoles('ADMIN', 'SUPPORT');

router.use(protect, requireSupport);
router.get('/stats',                  ctrl.stats);
router.get('/booking',                ctrl.findBooking);
router.get('/passenger',              ctrl.findPassenger);
router.post('/bookings/:id/cancel',   ctrl.cancelBooking);
router.post('/bookings/:id/refund',   ctrl.refundBooking);
router.get('/complaints',             ctrl.getComplaints);
router.post('/complaints',            ctrl.createComplaint);
router.patch('/complaints/:id',       ctrl.updateComplaint);
module.exports = router;
