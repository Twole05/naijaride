// src/modules/bookings/booking.service.js
const { prisma } = require('../../config/database');
const { lockSeats, releaseSeats } = require('../../config/redis');
const { AppError } = require('../../middleware/error.middleware');

const SEAT_LOCK_TTL = parseInt(process.env.SEAT_LOCK_TTL) || 600; // 10 min

async function createBooking(userId, { tripId, seatNumbers }) {
  if (!seatNumbers?.length) throw new AppError('Select at least one seat', 400);
  const requestedSeats = [...new Set(seatNumbers.map(Number))];

  if (requestedSeats.length !== seatNumbers.length) {
    throw new AppError('Duplicate seats selected', 400);
  }

  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip) throw new AppError('Trip not found', 404);
  if (trip.status === 'CANCELLED') throw new AppError('This trip has been cancelled', 400);
  if (trip.seatsBooked + requestedSeats.length > trip.seatsTotal) {
    throw new AppError('Not enough seats available', 400);
  }

  // Validate seat numbers
  requestedSeats.forEach((s) => {
    if (!Number.isInteger(s)) throw new AppError('Seat numbers must be whole numbers', 400);
    if (s < 1 || s > trip.seatsTotal) throw new AppError(`Seat ${s} does not exist on this bus`, 400);
  });

  const conflictingBooking = await prisma.booking.findFirst({
    where: {
      tripId,
      seatNumbers: { hasSome: requestedSeats },
      OR: [
        { status: 'CONFIRMED' },
        { status: 'PENDING', expiresAt: { gt: new Date() } },
      ],
    },
    select: { id: true },
  });

  if (conflictingBooking) {
    throw new AppError('One or more seats are already taken. Please choose different seats.', 409);
  }

  // Lock seats in Redis atomically
  const booking = await prisma.booking.create({
    data: {
      userId,
      tripId,
      seatNumbers: requestedSeats,
      totalKobo: trip.priceKobo * requestedSeats.length,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + SEAT_LOCK_TTL * 1000),
    },
  });

  const locked = await lockSeats(tripId, requestedSeats, booking.id, SEAT_LOCK_TTL);
  if (!locked) {
    await prisma.booking.update({ where: { id: booking.id }, data: { status: 'EXPIRED' } });
    throw new AppError('One or more seats are already taken. Please choose different seats.', 409);
  }

  return {
    ...booking,
    totalNaira: booking.totalKobo / 100,
    expiresInSeconds: SEAT_LOCK_TTL,
  };
}

async function confirmBooking(bookingId) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      trip: true,
      user: { select: { phone: true, firstName: true, lastName: true } },
    },
  });

  if (!booking) throw new AppError('Booking not found', 404);
  if (booking.status !== 'PENDING') throw new AppError('Booking is not pending', 400);
  if (new Date() > booking.expiresAt) {
    await expireBooking(bookingId);
    throw new AppError('Booking has expired. Please start over.', 410);
  }

  const conflictingBooking = await prisma.booking.findFirst({
    where: {
      id: { not: bookingId },
      tripId: booking.tripId,
      status: 'CONFIRMED',
      seatNumbers: { hasSome: booking.seatNumbers },
    },
    select: { id: true },
  });

  if (conflictingBooking) {
    await expireBooking(bookingId);
    throw new AppError('One or more seats are already taken. Please choose different seats.', 409);
  }

  const [confirmed] = await prisma.$transaction([
    prisma.booking.update({ where: { id: bookingId }, data: { status: 'CONFIRMED' } }),
    prisma.trip.update({
      where: { id: booking.tripId },
      data: { seatsBooked: { increment: booking.seatNumbers.length } },
    }),
  ]);

  await releaseSeats(booking.tripId, booking.seatNumbers);

  return confirmed;
}

async function cancelBooking(bookingId, userId) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: { payment: true },
  });

  if (!booking) throw new AppError('Booking not found', 404);
  if (booking.status === 'CANCELLED') throw new AppError('Already cancelled', 400);
  if (booking.status === 'COMPLETED') throw new AppError('Cannot cancel a completed booking', 400);

  const wasPaid = booking.payment?.status === 'SUCCESS';

  await prisma.$transaction([
    prisma.booking.update({ where: { id: bookingId }, data: { status: 'CANCELLED' } }),
    // Only decrement if confirmed (i.e. seats were counted)
    ...(booking.status === 'CONFIRMED'
      ? [prisma.trip.update({
          where: { id: booking.tripId },
          data: { seatsBooked: { decrement: booking.seatNumbers.length } },
        })]
      : []),
  ]);

  await releaseSeats(booking.tripId, booking.seatNumbers);

  return { refundRequired: wasPaid, amountKobo: booking.totalKobo };
}

async function expireBooking(bookingId) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== 'PENDING') return;

  await prisma.booking.update({ where: { id: bookingId }, data: { status: 'EXPIRED' } });
  await releaseSeats(booking.tripId, booking.seatNumbers);
}

async function getBookingById(bookingId, userId) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      trip: {
        include: {
          route: { include: { fromCity: true, toCity: true } },
          operator: { select: { companyName: true } },
          bus: { select: { plateNumber: true, model: true } },
        },
      },
      payment: true,
    },
  });
  if (!booking) throw new AppError('Booking not found', 404);
  return booking;
}

// Get all bookings for a trip (operator use)
async function getTripBookings(tripId, operatorId) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, operatorId } });
  if (!trip) throw new AppError('Trip not found', 403);

  return prisma.booking.findMany({
    where: { tripId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
    include: {
      user: { select: { firstName: true, lastName: true, phone: true } },
      payment: { select: { status: true, channel: true } },
    },
    orderBy: { seatNumbers: 'asc' },
  });
}

module.exports = { createBooking, confirmBooking, cancelBooking, expireBooking, getBookingById, getTripBookings };
