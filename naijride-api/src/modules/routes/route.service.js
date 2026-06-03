// src/modules/routes/route.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function getAllCities() {
  return prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
}

async function getAllRoutes({ fromCityId, toCityId } = {}) {
  return prisma.route.findMany({
    where: {
      isActive: true,
      ...(fromCityId && { fromCityId }),
      ...(toCityId && { toCityId }),
    },
    include: {
      fromCity: true,
      toCity: true,
      stops: { include: { city: true }, orderBy: { order: 'asc' } },
    },
  });
}

async function getRouteById(id) {
  const route = await prisma.route.findUnique({
    where: { id },
    include: {
      fromCity: true,
      toCity: true,
      stops: { include: { city: true }, orderBy: { order: 'asc' } },
    },
  });
  if (!route) throw new AppError('Route not found', 404);
  return route;
}

async function createCity(data) {
  return prisma.city.create({ data });
}

async function createRoute(data) {
  const { fromCityId, toCityId, distanceKm, durationMins, stops = [] } = data;

  return prisma.route.create({
    data: {
      fromCityId,
      toCityId,
      distanceKm,
      durationMins,
      stops: {
        create: stops.map((s, i) => ({
          cityId: s.cityId,
          order: i + 1,
          offsetMins: s.offsetMins,
        })),
      },
    },
    include: { fromCity: true, toCity: true, stops: { include: { city: true } } },
  });
}

module.exports = { getAllCities, getAllRoutes, getRouteById, createCity, createRoute };
