// src/modules/auth/auth.controller.js
const authService = require('./auth.service');
const { success } = require('../../utils/response');
const { validationResult } = require('express-validator');
const { AppError } = require('../../middleware/error.middleware');

async function sendOtp(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new AppError(errors.array()[0].msg, 422);

    const result = await authService.sendOtpToPhone(req.body.phone);
    success(res, result, 'OTP sent successfully');
  } catch (err) { next(err); }
}

async function verifyOtp(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new AppError(errors.array()[0].msg, 422);

    const result = await authService.verifyOtpAndLogin(req.body.phone, req.body.code);
    success(res, result, 'Login successful');
  } catch (err) { next(err); }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token required', 400);
    const result = await authService.refreshAccessToken(refreshToken);
    success(res, result, 'Token refreshed');
  } catch (err) { next(err); }
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.user.id);
    success(res, {}, 'Logged out successfully');
  } catch (err) { next(err); }
}

module.exports = { sendOtp, verifyOtp, refresh, logout };
