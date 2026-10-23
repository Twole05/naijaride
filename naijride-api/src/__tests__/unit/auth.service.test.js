// src/__tests__/unit/auth.service.test.js
const { prisma } = require('../../config/database');
const redis = require('../../config/redis');

jest.mock('../../config/database', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    otpCode: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

const authService = require('../../modules/auth/auth.service');

const mockUser = {
  id: 'user-123',
  phone: '+2348012345678',
  firstName: 'Tunde',
  lastName: 'Okafor',
  role: 'PASSENGER',
  isVerified: false,
  isActive: true,
};

describe('Auth Service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('sendOtpToPhone', () => {
    it('normalises 080 numbers to +234', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.otpCode.updateMany.mockResolvedValue({});
      prisma.otpCode.create.mockResolvedValue({});

      const result = await authService.sendOtpToPhone('08012345678');
      expect(result.phone).toBe('+2348012345678');
    });

    it('creates new user if not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(mockUser);
      prisma.otpCode.updateMany.mockResolvedValue({});
      prisma.otpCode.create.mockResolvedValue({});

      await authService.sendOtpToPhone('+2348012345678');
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ phone: '+2348012345678' }) })
      );
    });

    it('caches OTP in Redis with TTL', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.otpCode.updateMany.mockResolvedValue({});
      prisma.otpCode.create.mockResolvedValue({});

      await authService.sendOtpToPhone('+2348012345678');
      expect(redis.setEx).toHaveBeenCalledWith(
        'otp:+2348012345678',
        expect.any(Number),
        expect.objectContaining({ userId: mockUser.id })
      );
    });
  });

  describe('verifyOtpAndLogin', () => {
    it('returns tokens on valid OTP', async () => {
      redis.get.mockResolvedValue({ code: '123456', userId: mockUser.id });
      prisma.user.update.mockResolvedValue({ ...mockUser, isVerified: true });
      prisma.otpCode.updateMany.mockResolvedValue({});

      const result = await authService.verifyOtpAndLogin('+2348012345678', '123456');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.isVerified).toBe(true);
    });

    it('throws on invalid OTP', async () => {
      redis.get.mockResolvedValue({ code: '999999', userId: mockUser.id });

      await expect(authService.verifyOtpAndLogin('+2348012345678', '123456'))
        .rejects.toThrow('Invalid or expired OTP');
    });

    it('throws when OTP not in cache', async () => {
      redis.get.mockResolvedValue(null);

      await expect(authService.verifyOtpAndLogin('+2348012345678', '123456'))
        .rejects.toThrow('Invalid or expired OTP');
    });
  });
});
