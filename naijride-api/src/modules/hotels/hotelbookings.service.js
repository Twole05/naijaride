// src/modules/hotels/hotelbookings.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function createHotelBooking(data) {
  const { hotelId, checkInDate, checkOutDate, numberOfRooms, specialRequests } = data;
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const rooms = Number(numberOfRooms);
  const numberOfNights = Math.ceil((checkOut - checkIn) / (24 * 60 * 60 * 1000));

  if (!hotelId || !Number.isInteger(rooms) || rooms < 1 || Number.isNaN(checkIn.valueOf()) || Number.isNaN(checkOut.valueOf()) || numberOfNights < 1) {
    throw new AppError('Provide valid check-in/check-out dates and at least one room', 400);
  }

  return prisma.$transaction(async (tx) => {
    const hotel = await tx.hotel.findUnique({ where: { id: hotelId } });
    if (!hotel || !hotel.isActive) throw new AppError('Hotel not found', 404);

    const totalKobo = hotel.pricePerNightKobo * numberOfNights * rooms;
    const availability = await tx.hotel.updateMany({
      where: { id: hotelId, roomsAvailable: { gte: rooms } },
      data: { roomsAvailable: { decrement: rooms } },
    });
    if (availability.count !== 1) throw new AppError(`Only ${hotel.roomsAvailable} rooms available`, 400);
    return tx.hotelBooking.create({
      data: { hotelId, checkInDate: checkIn, checkOutDate: checkOut, numberOfNights, numberOfRooms: rooms, totalKobo, specialRequests },
      include: { hotel: true },
    });
  });
}

async function getHotelBookingById(id) {
  const booking = await prisma.hotelBooking.findUnique({
    where: { id },
    include: { hotel: true, bookings: true },
  });
  if (!booking) throw new AppError('Hotel booking not found', 404);
  return booking;
}

async function updateHotelBooking(id, data) {
  const booking = await prisma.hotelBooking.findUnique({ where: { id } });
  if (!booking) throw new AppError('Hotel booking not found', 404);

  const { checkInDate, checkOutDate, numberOfRooms, specialRequests, status } = data;

  return prisma.hotelBooking.update({
    where: { id },
    data: {
      ...(checkInDate && { checkInDate: new Date(checkInDate) }),
      ...(checkOutDate && { checkOutDate: new Date(checkOutDate) }),
      ...(numberOfRooms !== undefined && { numberOfRooms }),
      ...(specialRequests !== undefined && { specialRequests }),
      ...(status && { status }),
    },
    include: { hotel: true },
  });
}

async function cancelHotelBooking(id) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.hotelBooking.findUnique({ where: { id } });
    if (!booking) throw new AppError('Hotel booking not found', 404);
    if (booking.status === 'CANCELLED') throw new AppError('Hotel booking is already cancelled', 400);

    await tx.hotel.update({ where: { id: booking.hotelId }, data: { roomsAvailable: { increment: booking.numberOfRooms } } });
    return tx.hotelBooking.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  });
}

async function completeHotelBooking(id) {
  const booking = await prisma.hotelBooking.findUnique({ where: { id } });
  if (!booking) throw new AppError('Hotel booking not found', 404);

  return prisma.hotelBooking.update({
    where: { id },
    data: { status: 'COMPLETED' },
  });
}

async function getBookingsByHotel(hotelId, filters = {}) {
  const { status, page = 1, limit = 20 } = filters;

  const where = { hotelId };
  if (status) where.status = status;

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    prisma.hotelBooking.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { checkInDate: 'desc' },
      include: { hotel: true, bookings: { include: { user: { select: { phone: true, firstName: true, lastName: true } } } } },
    }),
    prisma.hotelBooking.count({ where }),
  ]);

  return { bookings, total, page: Number(page), limit: Number(limit) };
}

module.exports = {
  createHotelBooking,
  getHotelBookingById,
  updateHotelBooking,
  cancelHotelBooking,
  completeHotelBooking,
  getBookingsByHotel,
};
