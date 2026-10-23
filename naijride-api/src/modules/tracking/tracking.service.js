// src/modules/tracking/tracking.service.js
const { prisma } = require('../../config/database');
const { setEx, get } = require('../../config/redis');
const { AppError } = require('../../middleware/error.middleware');
const logger = require('../../config/logger');

const LOCATION_TTL = 30; // seconds — if no update in 30s, last known location used

async function updateLocation(tripId, driverUserId, { lat, lng, speedKph, heading }) {
  // Verify driver is assigned to this trip
  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      driver: { userId: driverUserId },
      status: { in: ['BOARDING', 'DEPARTED'] },
    },
  });

  if (!trip) throw new AppError('Trip not found or you are not the assigned driver', 403);

  const location = { lat, lng, speedKph, heading, updatedAt: new Date().toISOString() };

  // Cache latest location in Redis for real-time reads
  await setEx(`location:${tripId}`, LOCATION_TTL, location);

  // Persist to DB (async, fire-and-forget for performance)
  prisma.tripTracking.create({
    data: { tripId, lat, lng, speedKph, heading },
  }).catch((err) => {
    // Log error but don't block the request
    logger.error('Failed to persist trip tracking data', { tripId, error: err.message });
  });

  return location;
}

async function getLatestLocation(tripId, userId) {
  // Verify user has a confirmed booking on this trip
  const booking = await prisma.booking.findFirst({
    where: { tripId, userId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
  });

  if (!booking) throw new AppError('You do not have a booking on this trip', 403);

  const live = await get(`location:${tripId}`);
  if (live) return { ...live, isLive: true };

  // Fall back to last DB record
  const last = await prisma.tripTracking.findFirst({
    where: { tripId },
    orderBy: { timestamp: 'desc' },
  });

  if (!last) throw new AppError('No location data available yet', 404);

  return {
    lat: last.lat,
    lng: last.lng,
    speedKph: last.speedKph,
    heading: last.heading,
    updatedAt: last.timestamp.toISOString(),
    isLive: false,
  };
}

async function getTripHistory(tripId, operatorId) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, operatorId } });
  if (!trip) throw new AppError('Trip not found', 404);

  return prisma.tripTracking.findMany({
    where: { tripId },
    orderBy: { timestamp: 'asc' },
    select: { lat: true, lng: true, speedKph: true, timestamp: true },
  });
}

module.exports = { updateLocation, getLatestLocation, getTripHistory };
