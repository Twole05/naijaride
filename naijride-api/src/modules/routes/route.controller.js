// src/modules/routes/route.controller.js
const routeService = require('./route.service');
const { success, created } = require('../../utils/response');

async function getCities(req, res, next) {
  try {
    const cities = await routeService.getAllCities();
    success(res, cities);
  } catch (err) { next(err); }
}

async function getRoutes(req, res, next) {
  try {
    const routes = await routeService.getAllRoutes(req.query);
    success(res, routes);
  } catch (err) { next(err); }
}

async function getRoute(req, res, next) {
  try {
    const route = await routeService.getRouteById(req.params.id);
    success(res, route);
  } catch (err) { next(err); }
}

async function addCity(req, res, next) {
  try {
    const city = await routeService.createCity(req.body);
    created(res, city, 'City created');
  } catch (err) { next(err); }
}

async function addRoute(req, res, next) {
  try {
    const route = await routeService.createRoute(req.body);
    created(res, route, 'Route created');
  } catch (err) { next(err); }
}

module.exports = { getCities, getRoutes, getRoute, addCity, addRoute };
