// src/modules/trips/trip.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function searchTrips({ fromCityId, toCityId, date, passengers = 1 }) {
  if (!fromCityId || !toCityId || !date) {
    throw new AppError('fromCityId, toCityId and date are required', 400);
  }

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const trips = await prisma.trip.findMany({
    where: {
      status: { in: ['SCHEDULED', 'BOARDING'] },
      departureTime: { gte: startOfDay, lte: endOfDay },
      route: { fromCityId, toCityId, isActive: true },
      // Enough seats available
      seatsBooked: { lte: prisma.trip.fields.seatsTotal - Number(passengers) },
    },
    include: {
      route: { include: { fromCity: true, toCity: true, stops: { include: { city: true } } } },
      operator: { select: { id: true, companyName: true, logoUrl: true } },
      bus: { select: { id: true, model: true, amenities: true, capacity: true } },
    },
    orderBy: { departureTime: 'asc' },
  });

  // Attach available seats count
  return trips.map((t) => ({
    ...t,
    seatsAvailable: t.seatsTotal - t.seatsBooked,
    priceNaira: t.priceKobo / 100,
  }));
}

async function getTripById(id) {
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      route: { include: { fromCity: true, toCity: true, stops: { include: { city: true } } } },
      operator: { select: { id: true, companyName: true, logoUrl: true } },
      bus: { select: { model: true, amenities: true, capacity: true, plateNumber: true } },
      driver: { select: { id: true, user: { select: { firstName: true, lastName: true, phone: true } } } },
    },
  });
  if (!trip) throw new AppError('Trip not found', 404);
  return { ...trip, seatsAvailable: trip.seatsTotal - trip.seatsBooked, priceNaira: trip.priceKobo / 100 };
}

async function createTrip(operatorId, data) {
  const { routeId, busId, driverId, departureTime, arrivalTime, priceNaira, seatsTotal } = data;

  // Verify bus belongs to operator
  const bus = await prisma.bus.findFirst({ where: { id: busId, operatorId } });
  if (!bus) throw new AppError('Bus not found or does not belong to your fleet', 403);

  return prisma.trip.create({
    data: {
      routeId,
      operatorId,
      busId,
      driverId,
      departureTime: new Date(departureTime),
      arrivalTime: new Date(arrivalTime),
      priceKobo: Math.round(priceNaira * 100),
      seatsTotal: seatsTotal || bus.capacity,
    },
    include: {
      route: { include: { fromCity: true, toCity: true } },
      bus: true,
    },
  });
}

async function updateTripStatus(tripId, operatorId, status) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, operatorId } });
  if (!trip) throw new AppError('Trip not found', 404);

  return prisma.trip.update({ where: { id: tripId }, data: { status } });
}

async function updateTrip(tripId, operatorId, data) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, operatorId } });
  if (!trip) throw new AppError('Trip not found', 404);

  const payload = {};
  if (data.routeId) payload.routeId = data.routeId;
  if (data.busId) {
    const bus = await prisma.bus.findFirst({ where: { id: data.busId, operatorId } });
    if (!bus) throw new AppError('Bus not found or does not belong to your fleet', 403);
    payload.busId = data.busId;
  }
  if (typeof data.driverId !== 'undefined') {
    if (data.driverId === '') {
      payload.driverId = null;
    } else {
      const driver = await prisma.driver.findUnique({ where: { id: data.driverId } });
      if (!driver) throw new AppError('Driver not found', 404);
      payload.driverId = data.driverId;
    }
  }
  if (data.departureTime) payload.departureTime = new Date(data.departureTime);
  if (data.arrivalTime) payload.arrivalTime = new Date(data.arrivalTime);
  if (typeof data.priceNaira !== 'undefined') payload.priceKobo = Math.round(Number(data.priceNaira) * 100);
  if (typeof data.seatsTotal !== 'undefined' && data.seatsTotal !== '') payload.seatsTotal = Number(data.seatsTotal);
  if (data.status) payload.status = data.status;

  if (Object.keys(payload).length === 0) {
    throw new AppError('No valid fields provided for update', 400);
  }

  return prisma.trip.update({ where: { id: tripId }, data: payload });
}

async function deleteTrip(tripId, operatorId) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, operatorId } });
  if (!trip) throw new AppError('Trip not found', 404);

  const bookings = await prisma.booking.count({ where: { tripId } });
  if (bookings > 0) {
    throw new AppError('Cannot delete a trip with bookings', 400);
  }

  return prisma.trip.delete({ where: { id: tripId } });
}

async function getOperatorTrips(operatorId, { page = 1, limit = 20, status }) {
  const skip = (page - 1) * limit;
  const where = { operatorId, ...(status && { status }) };

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { departureTime: 'desc' },
      include: {
        route: { include: { fromCity: true, toCity: true } },
        bus: { select: { plateNumber: true, model: true } },
        driver: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
        _count: { select: { bookings: true } },
      },
    }),
    prisma.trip.count({ where }),
  ]);

  return { trips, total };
}

module.exports = { searchTrips, getTripById, createTrip, updateTripStatus, updateTrip, deleteTrip, getOperatorTrips };
