// src/modules/users/user.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, phone: true, email: true,
      firstName: true, lastName: true,
      role: true, isVerified: true, createdAt: true,
    },
  });
  if (!user) throw new AppError('User not found', 404);
  return user;
}

async function updateProfile(userId, data) {
  const { firstName, lastName, email, fcmToken } = data;
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(email && { email }),
      ...(fcmToken && { fcmToken }),
    },
    select: {
      id: true, phone: true, email: true,
      firstName: true, lastName: true, role: true,
    },
  });
}

async function getMyBookings(userId, { page = 1, limit = 10 }) {
  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where: { userId },
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        trip: {
          include: {
            route: { include: { fromCity: true, toCity: true } },
            operator: { select: { companyName: true, logoUrl: true } },
          },
        },
        payment: { select: { status: true, channel: true, paidAt: true } },
      },
    }),
    prisma.booking.count({ where: { userId } }),
  ]);
  return { bookings, total };
}

module.exports = { getProfile, updateProfile, getMyBookings };
