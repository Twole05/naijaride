// src/__tests__/unit/payment.service.test.js
const crypto = require('crypto');

jest.mock('../../config/database', () => ({
  prisma: {
    booking: { findFirst: jest.fn() },
    payment: { upsert: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    trip: { findFirst: jest.fn() },
  },
}));

jest.mock('axios', () => ({
  create: () => ({
    post: jest.fn(),
    get: jest.fn(),
  }),
}));

const { prisma } = require('../../config/database');
const paymentService = require('../../modules/payments/payment.service');

describe('Payment Service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('handleWebhook', () => {
    it('rejects invalid signature', async () => {
      const payload = JSON.stringify({ event: 'charge.success', data: {} });
      await expect(paymentService.handleWebhook(payload, 'bad-signature'))
        .rejects.toThrow('Invalid webhook signature');
    });

    it('accepts valid Paystack signature', async () => {
      const payload = JSON.stringify({ event: 'charge.success', data: { reference: 'NR-TEST-123' } });
      const sig = crypto
        .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
        .update(payload)
        .digest('hex');

      prisma.payment.findUnique.mockResolvedValue(null);

      const result = await paymentService.handleWebhook(payload, sig);
      expect(result.received).toBe(true);
    });
  });

  describe('initiatePayment', () => {
    it('throws when booking not found', async () => {
      prisma.booking.findFirst.mockResolvedValue(null);
      await expect(paymentService.initiatePayment('user-123', 'bad-booking'))
        .rejects.toThrow('Booking not found');
    });

    it('throws when booking is not pending', async () => {
      prisma.booking.findFirst.mockResolvedValue({
        id: 'b1', status: 'CONFIRMED', userId: 'user-123', expiresAt: new Date(Date.now() + 60000),
        user: { email: 'test@test.com', phone: '+2348012345678', firstName: 'Test', lastName: 'User' },
        trip: { operator: { paystackSubaccount: null }, route: { fromCity: { name: 'Lagos' }, toCity: { name: 'Abuja' } }, departureTime: new Date() },
        totalKobo: 1200000, seatNumbers: [1], reference: 'ref-test',
      });
      await expect(paymentService.initiatePayment('user-123', 'b1'))
        .rejects.toThrow('not awaiting payment');
    });
  });
});
