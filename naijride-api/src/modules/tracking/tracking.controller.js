// src/modules/tracking/tracking.controller.js
const trackingService = require('./tracking.service');
const { success } = require('../../utils/response');

async function pushLocation(req, res, next) {
  try {
    const location = await trackingService.updateLocation(req.params.tripId, req.user.id, req.body);
    success(res, location, 'Location updated');
  } catch (err) { next(err); }
}

async function getLocation(req, res, next) {
  try {
    const location = await trackingService.getLatestLocation(req.params.tripId, req.user.id);
    success(res, location);
  } catch (err) { next(err); }
}

async function getHistory(req, res, next) {
  try {
    const operator = await require('../operators/operator.service').getByUserId(req.user.id);
    const history = await trackingService.getTripHistory(req.params.tripId, operator.id);
    success(res, history);
  } catch (err) { next(err); }
}

module.exports = { pushLocation, getLocation, getHistory };
