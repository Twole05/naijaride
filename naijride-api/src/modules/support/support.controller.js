const svc = require('./support.service');
const { success, paginate } = require('../../utils/response');
const wrap = fn => async (req,res,next) => { try { await fn(req,res,next); } catch(e){ next(e); } };

exports.stats          = wrap(async(req,res) => { success(res, await svc.getSupportStats()); });
exports.findBooking    = wrap(async(req,res) => { success(res, await svc.findBookingByRef(req.query.ref)); });
exports.findPassenger  = wrap(async(req,res) => { success(res, await svc.findPassengerByPhone(req.query.phone)); });
exports.cancelBooking  = wrap(async(req,res) => { success(res, await svc.supportCancelBooking(req.params.id, req.body.reason)); });
exports.refundBooking  = wrap(async(req,res) => { success(res, await svc.supportRefundBooking(req.params.id), 'Refund initiated'); });
exports.getComplaints  = wrap(async(req,res) => { const {complaints,total}=await svc.getComplaints(req.query); paginate(res,complaints,total,req.query.page||1,req.query.limit||20); });
exports.createComplaint= wrap(async(req,res) => { success(res, await svc.createComplaint(req.body), 'Complaint logged'); });
exports.updateComplaint= wrap(async(req,res) => { success(res, await svc.updateComplaint(req.params.id, req.body)); });
