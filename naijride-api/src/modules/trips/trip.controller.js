// src/modules/trips/trip.controller.js
const tripService = require('./trip.service');
const { success, created, paginate } = require('../../utils/response');

async function search(req, res, next) {
  try {
    const trips = await tripService.searchTrips(req.query);
    success(res, trips);
  } catch (err) { next(err); }
}

async function getTrip(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.id);
    success(res, trip);
  } catch (err) { next(err); }
}

async function createTrip(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const trip = await tripService.createTrip(operator.id, req.body);
    created(res, trip, 'Trip created');
  } catch (err) { next(err); }
}

async function updateStatus(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const trip = await tripService.updateTripStatus(req.params.id, operator.id, req.body.status);
    success(res, trip, 'Trip status updated');
  } catch (err) { next(err); }
}

async function myTrips(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const { page, limit, status } = req.query;
    const { trips, total } = await tripService.getOperatorTrips(operator.id, { page, limit, status });
    paginate(res, trips, total, page || 1, limit || 20);
  } catch (err) { next(err); }
}

module.exports = { search, getTrip, createTrip, updateStatus, myTrips };
