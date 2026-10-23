// src/modules/rideplans/rideplans.controller.js
const service = require('./rideplans.service');
const { success } = require('../../utils/response');

async function getAll(req, res, next) {
  try {
    const plans = await service.getAllPlans();
    success(res, plans, 'Ride plans retrieved');
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const plan = await service.getPlanById(req.params.id);
    success(res, plan);
  } catch (err) {
    next(err);
  }
}

async function getByType(req, res, next) {
  try {
    const plans = await service.getPlansByType(req.params.type);
    success(res, plans);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const plan = await service.createPlan(req.body);
    success(res, plan, 'Ride plan created', 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const plan = await service.updatePlan(req.params.id, req.body);
    success(res, plan, 'Ride plan updated');
  } catch (err) {
    next(err);
  }
}

async function deletePlan(req, res, next) {
  try {
    await service.deletePlan(req.params.id);
    success(res, null, 'Ride plan deleted');
  } catch (err) {
    next(err);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const { isActive } = req.body;
    const plan = await service.togglePlanStatus(req.params.id, isActive);
    success(res, plan, `Ride plan ${isActive ? 'activated' : 'deactivated'}`);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAll,
  getById,
  getByType,
  create,
  update,
  deletePlan,
  toggleStatus,
};
