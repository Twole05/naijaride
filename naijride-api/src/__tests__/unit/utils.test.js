// src/__tests__/unit/utils.test.js
const { signAccessToken, signRefreshToken, verifyToken } = require('../../utils/jwt');
const { AppError } = require('../../middleware/error.middleware');

describe('JWT Utils', () => {
  const payload = { userId: 'user-123', role: 'PASSENGER' };

  it('signs and verifies access token', () => {
    const token = signAccessToken(payload);
    expect(typeof token).toBe('string');
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.role).toBe(payload.role);
  });

  it('signs and verifies refresh token', () => {
    const token = signRefreshToken(payload);
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(payload.userId);
  });

  it('throws on invalid token', () => {
    expect(() => verifyToken('invalid.token.here')).toThrow();
  });

  it('throws on tampered token', () => {
    const token = signAccessToken(payload);
    const parts = token.split('.');
    parts[1] = Buffer.from(JSON.stringify({ userId: 'hacker', role: 'ADMIN' })).toString('base64');
    expect(() => verifyToken(parts.join('.'))).toThrow();
  });
});

describe('AppError', () => {
  it('creates error with correct status code', () => {
    const err = new AppError('Not found', 404);
    expect(err.message).toBe('Not found');
    expect(err.statusCode).toBe(404);
    expect(err.isOperational).toBe(true);
  });

  it('defaults to 400 status code', () => {
    const err = new AppError('Bad request');
    expect(err.statusCode).toBe(400);
  });
});

describe('Trip pricing', () => {
  it('converts priceKobo to naira correctly', () => {
    const priceKobo = 1200000;
    expect(priceKobo / 100).toBe(12000);
  });

  it('converts naira to kobo correctly', () => {
    const priceNaira = 12000;
    expect(Math.round(priceNaira * 100)).toBe(1200000);
  });
});
