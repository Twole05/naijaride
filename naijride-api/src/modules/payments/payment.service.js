// src/modules/payments/payment.service.js
const axios = require('axios');
const crypto = require('crypto');
const { prisma } = require('../../config/database');
const { confirmBooking, expireBooking } = require('../bookings/booking.service');
const { sendBookingConfirmation } = require('../notifications/sms.service');
const { AppError } = require('../../middleware/error.middleware');
const logger = require('../../config/logger');

const PAYSTACK_BASE = 'https://api.paystack.co';

const paystackHttp = axios.create({
  baseURL: PAYSTACK_BASE,
  headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
});

async function initiatePayment(userId, bookingId) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      user: { select: { email: true, phone: true, firstName: true, lastName: true } },
      trip: {
        include: {
          route: { include: { fromCity: true, toCity: true } },
          operator: { select: { paystackSubaccount: true, companyName: true } },
        },
      },
    },
  });

  if (!booking) throw new AppError('Booking not found', 404);
  if (booking.status !== 'PENDING') throw new AppError('Booking is not awaiting payment', 400);
  if (new Date() > booking.expiresAt) {
    await expireBooking(bookingId);
    throw new AppError('Booking expired. Please start over.', 410);
  }

  const reference = `NR-${booking.reference.split('-')[0].toUpperCase()}-${Date.now()}`;

  const payload = {
    email: booking.user.email || `${booking.user.phone.replace('+', '')}@naijride.ng`,
    amount: booking.totalKobo,
    reference,
    metadata: {
      bookingId,
      userId,
      custom_fields: [
        { display_name: 'Route', variable_name: 'route', value: `${booking.trip.route.fromCity.name} → ${booking.trip.route.toCity.name}` },
        { display_name: 'Seats', variable_name: 'seats', value: booking.seatNumbers.join(', ') },
      ],
    },
    callback_url: `${process.env.FRONTEND_URL}/booking/confirm?ref=${reference}`,
  };

  // Split payment to operator's subaccount if configured
  if (booking.trip.operator.paystackSubaccount) {
    payload.split_code = booking.trip.operator.paystackSubaccount;
  }

  const { data } = await paystackHttp.post('/transaction/initialize', payload);

  // Persist payment record
  await prisma.payment.upsert({
    where: { bookingId },
    update: { paystackReference: reference, status: 'PENDING' },
    create: { bookingId, paystackReference: reference, amountKobo: booking.totalKobo, status: 'PENDING' },
  });

  return {
    authorizationUrl: data.data.authorization_url,
    reference,
    amountNaira: booking.totalKobo / 100,
  };
}

async function verifyPayment(reference) {
  const { data } = await paystackHttp.get(`/transaction/verify/${reference}`);
  return data.data;
}

async function handleWebhook(rawBody, signature) {
  // Verify Paystack signature
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (hash !== signature) {
    throw new AppError('Invalid webhook signature', 401);
  }

  const event = JSON.parse(rawBody);
  logger.info({ event: 'paystack_webhook', type: event.event });

  if (event.event === 'charge.success') {
    await handleChargeSuccess(event.data);
  }

  if (event.event === 'refund.processed') {
    await handleRefund(event.data);
  }

  return { received: true };
}

async function handleChargeSuccess(data) {
  const payment = await prisma.payment.findUnique({
    where: { paystackReference: data.reference },
    include: {
      booking: {
        include: {
          user: { select: { phone: true, firstName: true } },
          trip: { include: { route: { include: { fromCity: true, toCity: true } } } },
        },
      },
    },
  });

  if (!payment) {
    logger.warn({ event: 'webhook_no_payment', reference: data.reference });
    return;
  }

  if (payment.status === 'SUCCESS') return; // Idempotent

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'SUCCESS',
      channel: data.channel,
      paidAt: new Date(),
    },
  });

  await confirmBooking(payment.bookingId);

  // Fire SMS confirmation
  try {
    const { booking } = payment;
    await sendBookingConfirmation(booking.user.phone, {
      passengerName: booking.user.firstName,
      from: booking.trip.route.fromCity.name,
      to: booking.trip.route.toCity.name,
      departure: booking.trip.departureTime.toLocaleString('en-NG'),
      reference: payment.paystackReference,
      seats: booking.seatNumbers,
    });
  } catch (smsErr) {
    logger.error({ event: 'sms_confirmation_failed', error: smsErr.message });
  }
}

async function handleRefund(data) {
  await prisma.payment.updateMany({
    where: { paystackReference: data.transaction_reference },
    data: { status: 'REFUNDED' },
  });
}

async function initiateRefund(bookingId, operatorId) {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: { booking: { include: { trip: true } } },
  });

  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status !== 'SUCCESS') throw new AppError('Payment is not eligible for refund', 400);
  if (payment.booking.trip.operatorId !== operatorId) throw new AppError('Forbidden', 403);

  const { data } = await paystackHttp.post('/refund', {
    transaction: payment.paystackReference,
    amount: payment.amountKobo,
  });

  await prisma.payment.update({ where: { id: payment.id }, data: { status: 'REFUNDED' } });

  return data.data;
}

module.exports = { initiatePayment, verifyPayment, handleWebhook, initiateRefund };
