// src/modules/operators/operator.controller.js
const operatorService = require('./operator.service');
const { success, created } = require('../../utils/response');

async function onboard(req, res, next) {
  try {
    const operator = await operatorService.onboardOperator(req.user.id, req.body);
    created(res, operator, 'Operator account created. Verification pending.');
  } catch (err) { next(err); }
}

async function getMe(req, res, next) {
  try {
    const operator = await operatorService.getByUserId(req.user.id);
    success(res, operator);
  } catch (err) { next(err); }
}

async function updateMe(req, res, next) {
  try {
    const operator = await operatorService.updateOperator(req.user.id, req.body);
    success(res, operator, 'Profile updated');
  } catch (err) { next(err); }
}

async function dashboard(req, res, next) {
  try {
    const data = await operatorService.getDashboard(req.user.id);
    success(res, data);
  } catch (err) { next(err); }
}

// Fleet
async function addBus(req, res, next) {
  try {
    const bus = await operatorService.addBus(req.user.id, req.body);
    created(res, bus, 'Bus added to fleet');
  } catch (err) { next(err); }
}

async function getFleet(req, res, next) {
  try {
    const fleet = await operatorService.getFleet(req.user.id);
    success(res, fleet);
  } catch (err) { next(err); }
}

async function updateBus(req, res, next) {
  try {
    const bus = await operatorService.updateBus(req.user.id, req.params.busId, req.body);
    success(res, bus, 'Bus updated');
  } catch (err) { next(err); }
}

// Drivers
async function addDriver(req, res, next) {
  try {
    const driver = await operatorService.addDriver(req.user.id, req.body);
    created(res, driver, 'Driver added');
  } catch (err) { next(err); }
}

async function getDrivers(req, res, next) {
  try {
    const drivers = await operatorService.getDrivers(req.user.id);
    success(res, drivers);
  } catch (err) { next(err); }
}

module.exports = { onboard, getMe, updateMe, dashboard, addBus, getFleet, updateBus, addDriver, getDrivers };
