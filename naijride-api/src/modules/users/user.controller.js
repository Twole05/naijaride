// src/modules/users/user.controller.js
const userService = require('./user.service');
const { success, paginate } = require('../../utils/response');

async function getMe(req, res, next) {
  try {
    const user = await userService.getProfile(req.user.id);
    success(res, user);
  } catch (err) { next(err); }
}

async function updateMe(req, res, next) {
  try {
    const user = await userService.updateProfile(req.user.id, req.body);
    success(res, user, 'Profile updated');
  } catch (err) { next(err); }
}

async function myBookings(req, res, next) {
  try {
    const { page = 1, limit = 10 } = req.query;
    const { bookings, total } = await userService.getMyBookings(req.user.id, { page, limit });
    paginate(res, bookings, total, page, limit);
  } catch (err) { next(err); }
}

module.exports = { getMe, updateMe, myBookings };
