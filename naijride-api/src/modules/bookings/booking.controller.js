// src/modules/bookings/booking.controller.js
const bookingService = require('./booking.service');
const { success, created } = require('../../utils/response');

async function create(req, res, next) {
  try {
    const booking = await bookingService.createBooking(req.user.id, req.body);
    created(res, booking, 'Seats held for 10 minutes. Complete payment to confirm.');
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const booking = await bookingService.getBookingById(req.params.id, req.user.id);
    success(res, booking);
  } catch (err) { next(err); }
}

async function cancel(req, res, next) {
  try {
    const result = await bookingService.cancelBooking(req.params.id, req.user.id);
    success(res, result, result.refundRequired ? 'Booking cancelled. Refund will be processed.' : 'Booking cancelled.');
  } catch (err) { next(err); }
}

async function tripPassengers(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const bookings = await bookingService.getTripBookings(req.params.tripId, operator.id);
    success(res, bookings);
  } catch (err) { next(err); }
}

module.exports = { create, getOne, cancel, tripPassengers };
