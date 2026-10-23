// src/__tests__/setup.js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_at_least_32_chars_long';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_dummy';
process.env.PAYSTACK_WEBHOOK_SECRET = 'test_webhook_secret';
process.env.TERMII_API_KEY = 'test_key';
process.env.SEAT_LOCK_TTL = '600';
process.env.OTP_EXPIRES_MINS = '10';

// Mock Redis
jest.mock('../config/redis', () => ({
  connectRedis: jest.fn().mockResolvedValue(true),
  setEx: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue(null),
  del: jest.fn().mockResolvedValue(1),
  lockSeats: jest.fn().mockResolvedValue(true),
  releaseSeats: jest.fn().mockResolvedValue(1),
}));

// Mock SMS
jest.mock('../modules/notifications/sms.service', () => ({
  sendOtp: jest.fn().mockResolvedValue({ message_id: 'test-id' }),
  sendSms: jest.fn().mockResolvedValue({}),
  sendBookingConfirmation: jest.fn().mockResolvedValue({}),
}));
