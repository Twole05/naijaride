// src/modules/support/support.service.js
const { prisma } = require('../../config/database');
const { releaseSeats } = require('../../config/redis');
const { AppError } = require('../../middleware/error.middleware');
const logger = require('../../config/logger');
const axios = require('axios');

const paystackHttp = axios.create({
  baseURL: 'https://api.paystack.co',
  headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
});

async function findBookingByRef(ref) {
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ reference: { contains: ref, mode: 'insensitive' } }, { id: ref }] },
    include: {
      user: { select: { id:true, phone:true, firstName:true, lastName:true, email:true } },
      trip: { include: { route: { include: { fromCity:true, toCity:true } }, operator: { select: { companyName:true } }, bus: { select: { plateNumber:true, model:true } } } },
      payment: true,
    },
  });
  if (!booking) throw new AppError('Booking not found', 404);
  return booking;
}

async function findPassengerByPhone(phone) {
  const normalised = phone.startsWith('0') ? `+234${phone.slice(1)}` : phone;
  const user = await prisma.user.findUnique({
    where: { phone: normalised },
    include: {
      bookings: {
        take: 10, orderBy: { createdAt: 'desc' },
        include: { trip: { include: { route: { include: { fromCity:true, toCity:true } } } }, payment: { select: { status:true, amountKobo:true } } },
      },
    },
  });
  if (!user) throw new AppError('Passenger not found', 404);
  return user;
}

async function supportCancelBooking(bookingId, _reason) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment:true } });
  if (!booking) throw new AppError('Booking not found', 404);
  if (['CANCELLED','EXPIRED'].includes(booking.status)) throw new AppError('Already cancelled', 400);
  await prisma.$transaction([
    prisma.booking.update({ where: { id: bookingId }, data: { status: 'CANCELLED' } }),
    ...(booking.status === 'CONFIRMED' ? [prisma.trip.update({ where: { id: booking.tripId }, data: { seatsBooked: { decrement: booking.seatNumbers.length } } })] : []),
  ]);
  await releaseSeats(booking.tripId, booking.seatNumbers);
  return { cancelled: true, refundRequired: booking.payment?.status === 'SUCCESS', amountKobo: booking.totalKobo };
}

async function supportRefundBooking(bookingId) {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: { booking: true },
  });

  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status !== 'SUCCESS') throw new AppError('Payment is not eligible for refund', 400);

  const { data } = await paystackHttp.post('/refund', {
    transaction: payment.paystackReference,
    amount: payment.amountKobo,
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: 'REFUNDED' },
  });

  return data.data;
}

async function getComplaints({ page=1, limit=20, status, priority }={}) {
  const skip = (page-1)*limit;
  const where = { ...(status && { status }), ...(priority && { priority }) };
  const [complaints, total] = await Promise.all([
    prisma.complaint.findMany({ where, skip, take:Number(limit), orderBy:{ createdAt:'desc' }, include:{ booking:{ include:{ user:{ select:{ phone:true, firstName:true, lastName:true } }, trip:{ include:{ route:{ include:{ fromCity:true, toCity:true } } } } } } } }),
    prisma.complaint.count({ where }),
  ]);
  return { complaints, total };
}

async function createComplaint(data) {
  const { bookingId, category, description, priority='MEDIUM' } = data;
  return prisma.complaint.create({ data: { bookingId, category, description, priority, status:'OPEN' } });
}

async function updateComplaint(id, { status, resolution, agentNote }) {
  return prisma.complaint.update({ where: { id }, data: { ...(status && { status }), ...(resolution && { resolution }), ...(agentNote && { agentNote }), ...(status === 'RESOLVED' && { resolvedAt: new Date() }) } });
}

async function getSupportStats() {
  try {
    const [open, inProgress, resolved, total] = await Promise.all([
      prisma.complaint.count({ where: { status:'OPEN' } }),
      prisma.complaint.count({ where: { status:'IN_PROGRESS' } }),
      prisma.complaint.count({ where: { status:'RESOLVED' } }),
      prisma.complaint.count(),
    ]);
    return { open, inProgress, resolved, total };
  } catch (err) {
    logger.error('Failed to fetch support stats', { error: err.message });
    // Return reasonable defaults but log the error
    return { open: 0, inProgress: 0, resolved: 0, total: 0 };
  }
}

module.exports = { findBookingByRef, findPassengerByPhone, supportCancelBooking, supportRefundBooking, getComplaints, createComplaint, updateComplaint, getSupportStats };
