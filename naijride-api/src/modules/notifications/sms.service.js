// src/modules/notifications/sms.service.js
const axios = require('axios');
const logger = require('../../config/logger');

const TERMII_BASE = 'https://api.ng.termii.com/api';

async function sendSms(to, message) {
  try {
    const payload = {
      to,
      from: process.env.TERMII_SENDER_ID || 'NaijaRide',
      sms: message,
      type: 'plain',
      channel: 'generic',
      api_key: process.env.TERMII_API_KEY,
    };

    const { data } = await axios.post(`${TERMII_BASE}/sms/send`, payload);
    logger.info({ event: 'sms_sent', to, messageId: data.message_id });
    return data;
  } catch (err) {
    logger.error({ event: 'sms_failed', to, error: err.message });
    throw err;
  }
}

async function sendOtp(phone, code) {
  const message = `Your NaijaRide verification code is: ${code}. Valid for ${process.env.OTP_EXPIRES_MINS || 10} minutes. Do not share.`;
  return sendSms(phone, message);
}

async function sendBookingConfirmation(phone, { passengerName, from, to, departure, reference, seats }) {
  const msg =
    `Hi ${passengerName}, your NaijaRide ticket is confirmed!\n` +
    `Route: ${from} → ${to}\n` +
    `Departure: ${departure}\n` +
    `Seats: ${seats.join(', ')}\n` +
    `Ref: ${reference}`;
  return sendSms(phone, msg);
}

module.exports = { sendSms, sendOtp, sendBookingConfirmation };
