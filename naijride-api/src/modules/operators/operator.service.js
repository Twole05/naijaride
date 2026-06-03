// src/modules/operators/operator.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function getByUserId(userId) {
  const operator = await prisma.operator.findUnique({ where: { userId } });
  if (!operator) throw new AppError('Operator profile not found', 404);
  return operator;
}

async function onboardOperator(userId, data) {
  const { companyName, rcNumber, address } = data;

  // Upgrade user role to OPERATOR
  await prisma.user.update({ where: { id: userId }, data: { role: 'OPERATOR' } });

  return prisma.operator.create({
    data: { userId, companyName, rcNumber, address },
  });
}

async function updateOperator(userId, data) {
  const operator = await getByUserId(userId);
  const { companyName, address, bankCode, bankAccount } = data;

  return prisma.operator.update({
    where: { id: operator.id },
    data: {
      ...(companyName && { companyName }),
      ...(address && { address }),
      ...(bankCode && { bankCode }),
      ...(bankAccount && { bankAccount }),
    },
  });
}

async function getDashboard(userId) {
  const operator = await getByUserId(userId);

  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);

  const [
    totalTrips,
    todayTrips,
    totalBookings,
    totalRevenue,
    activeTrips,
    fleetSize,
  ] = await Promise.all([
    prisma.trip.count({ where: { operatorId: operator.id } }),
    prisma.trip.count({ where: { operatorId: operator.id, departureTime: { gte: todayStart, lte: todayEnd } } }),
    prisma.booking.count({
      where: { trip: { operatorId: operator.id }, status: { in: ['CONFIRMED', 'COMPLETED'] } },
    }),
    prisma.payment.aggregate({
      where: { booking: { trip: { operatorId: operator.id } }, status: 'SUCCESS' },
      _sum: { amountKobo: true },
    }),
    prisma.trip.count({ where: { operatorId: operator.id, status: { in: ['BOARDING', 'DEPARTED'] } } }),
    prisma.bus.count({ where: { operatorId: operator.id, status: 'ACTIVE' } }),
  ]);

  return {
    operator,
    stats: {
      totalTrips,
      todayTrips,
      totalBookings,
      totalRevenueNaira: (totalRevenue._sum.amountKobo || 0) / 100,
      activeTrips,
      fleetSize,
    },
  };
}

// ─── Fleet management ────────────────────────────────────────────────────────

async function addBus(userId, data) {
  const operator = await getByUserId(userId);
  const { plateNumber, model, capacity, amenities } = data;

  return prisma.bus.create({
    data: { operatorId: operator.id, plateNumber, model, capacity, amenities: amenities || [] },
  });
}

async function getFleet(userId) {
  const operator = await getByUserId(userId);
  return prisma.bus.findMany({
    where: { operatorId: operator.id },
    include: { _count: { select: { trips: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

async function updateBus(userId, busId, data) {
  const operator = await getByUserId(userId);
  const bus = await prisma.bus.findFirst({ where: { id: busId, operatorId: operator.id } });
  if (!bus) throw new AppError('Bus not found', 404);

  return prisma.bus.update({ where: { id: busId }, data });
}

// ─── Driver management ───────────────────────────────────────────────────────

async function addDriver(userId, driverData) {
  const operator = await getByUserId(userId); // eslint-disable-line no-unused-vars

  const { phone, firstName, lastName, licenseNo } = driverData;
  const normalised = phone.startsWith('0') ? `+234${phone.slice(1)}` : phone;

  // Create or find user
  let driverUser = await prisma.user.findUnique({ where: { phone: normalised } });
  if (!driverUser) {
    driverUser = await prisma.user.create({
      data: { phone: normalised, firstName, lastName, role: 'DRIVER', isVerified: true },
    });
  } else {
    await prisma.user.update({ where: { id: driverUser.id }, data: { role: 'DRIVER' } });
  }

  return prisma.driver.upsert({
    where: { userId: driverUser.id },
    update: { licenseNo },
    create: { userId: driverUser.id, licenseNo },
    include: { user: { select: { firstName: true, lastName: true, phone: true } } },
  });
}

async function getDrivers(userId) {
  const operator = await getByUserId(userId);

  // Get drivers assigned to this operator's trips
  const drivers = await prisma.driver.findMany({
    where: { trips: { some: { operatorId: operator.id } } },
    include: { user: { select: { firstName: true, lastName: true, phone: true } } },
    distinct: ['id'],
  });

  return drivers;
}

module.exports = {
  getByUserId, onboardOperator, updateOperator, getDashboard,
  addBus, getFleet, updateBus, addDriver, getDrivers,
};
