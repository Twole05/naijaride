// src/modules/admin/admin.controller.js
const svc = require('./admin.service');
const { success, paginate } = require('../../utils/response');

const wrap = fn => async (req,res,next) => { try { await fn(req,res,next); } catch(e){ next(e); } };

exports.stats    = wrap(async(req,res)=>{ success(res, await svc.getPlatformStats()); });
exports.revenue  = wrap(async(req,res)=>{ success(res, await svc.getRevenueChart()); });

exports.operators = wrap(async(req,res)=>{
  const {operators,total}=await svc.getAllOperators(req.query);
  paginate(res,operators,total,req.query.page||1,req.query.limit||20);
});
exports.verifyOperator = wrap(async(req,res)=>{
  const op=await svc.verifyOperator(req.params.id, req.body.isVerified);
  success(res,op, op.isVerified?'Operator verified':'Operator unverified');
});

exports.users = wrap(async(req,res)=>{
  const {users,total}=await svc.getAllUsers(req.query);
  paginate(res,users,total,req.query.page||1,req.query.limit||20);
});
exports.suspendUser = wrap(async(req,res)=>{
  const user=await svc.suspendUser(req.params.id, req.body.suspend);
  success(res,user, req.body.suspend?'User suspended':'User reactivated');
});

exports.bookings = wrap(async(req,res)=>{
  const {bookings,total}=await svc.getAllBookings(req.query);
  paginate(res,bookings,total,req.query.page||1,req.query.limit||20);
});
exports.payments = wrap(async(req,res)=>{
  const {payments,total}=await svc.getAllPayments(req.query);
  paginate(res,payments,total,req.query.page||1,req.query.limit||20);
});

exports.cities = wrap(async(req,res)=>{ success(res, await svc.getCitiesAdmin()); });
exports.routes = wrap(async(req,res)=>{ success(res, await svc.getAllRoutes()); });
exports.toggleCity  = wrap(async(req,res)=>{ success(res, await svc.toggleCity(req.params.id, req.body.active)); });
exports.toggleRoute = wrap(async(req,res)=>{ success(res, await svc.toggleRoute(req.params.id, req.body.active)); });
