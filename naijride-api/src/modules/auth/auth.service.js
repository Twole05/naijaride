// src/modules/auth/auth.service.js
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { prisma } = require('../../config/database');
const { setEx, get, del } = require('../../config/redis');
const { signAccessToken, signRefreshToken, verifyToken } = require('../../utils/jwt');
const { sendOtp } = require('../notifications/sms.service');
const { AppError } = require('../../middleware/error.middleware');
const logger = require('../../config/logger');

const OTP_TTL = (parseInt(process.env.OTP_EXPIRES_MINS) || 10) * 60;

function generateOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

async function sendOtpToPhone(phone) {
  // Normalise Nigerian numbers → +234
  const normalised = phone.startsWith('0') ? `+234${phone.slice(1)}` : phone;

  let user = await prisma.user.findUnique({ where: { phone: normalised } });

  if (!user) {
    // Auto-create on first OTP request
    user = await prisma.user.create({
      data: { phone: normalised, firstName: '', lastName: '', role: 'PASSENGER' },
    });
  }

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL * 1000);

  // Invalidate any previous OTPs
  await prisma.otpCode.updateMany({
    where: { userId: user.id, used: false },
    data: { used: true },
  });

  await prisma.otpCode.create({ data: { userId: user.id, code, expiresAt } });

  // Cache in Redis for fast lookup
  await setEx(`otp:${normalised}`, OTP_TTL, { code, userId: user.id });

  if (process.env.NODE_ENV === 'production') {
    await sendOtp(normalised, code);
  } else {
    logger.info(`[DEV] OTP for ${normalised}: ${code}`);
  }

  return { phone: normalised };
}

async function verifyOtpAndLogin(phone, code) {
  const normalised = phone.startsWith('0') ? `+234${phone.slice(1)}` : phone;

  const cached = await get(`otp:${normalised}`);
  if (!cached || cached.code !== code) {
    throw new AppError('Invalid or expired OTP', 401);
  }

  const user = await prisma.user.update({
    where: { id: cached.userId },
    data: { isVerified: true },
  });

  await del(`otp:${normalised}`);
  await prisma.otpCode.updateMany({
    where: { userId: user.id, used: false },
    data: { used: true },
  });

  const tokenPayload = { userId: user.id, role: user.role };
  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);

  // Cache refresh token
  await setEx(`refresh:${user.id}`, 30 * 24 * 3600, { token: refreshToken });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      phone: user.phone,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
      needsProfile: !user.firstName,
    },
  };
}

async function refreshAccessToken(refreshToken) {
  let decoded;
  try {
    decoded = verifyToken(refreshToken);
  } catch {
    throw new AppError('Invalid refresh token', 401);
  }

  const cached = await get(`refresh:${decoded.userId}`);
  if (!cached || cached.token !== refreshToken) {
    throw new AppError('Refresh token revoked', 401);
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user || !user.isActive) throw new AppError('User not found', 401);

  const newAccessToken = signAccessToken({ userId: user.id, role: user.role });
  return { accessToken: newAccessToken };
}

async function logout(userId) {
  await del(`refresh:${userId}`);
}

module.exports = { sendOtpToPhone, verifyOtpAndLogin, refreshAccessToken, logout };
