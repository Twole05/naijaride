// src/__tests__/unit/booking.service.test.js
const redis = require('../../config/redis');

jest.mock('../../config/database', () => ({
  prisma: {
    trip: { findUnique: jest.fn(), update: jest.fn() },
    booking: { create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const { prisma } = require('../../config/database');
const bookingService = require('../../modules/bookings/booking.service');

const mockTrip = {
  id: 'trip-123',
  status: 'SCHEDULED',
  seatsTotal: 30,
  seatsBooked: 5,
  priceKobo: 1200000,
  departureTime: new Date(Date.now() + 86400000),
};

const mockBooking = {
  id: 'booking-123',
  userId: 'user-123',
  tripId: 'trip-123',
  seatNumbers: [1, 2],
  totalKobo: 2400000,
  status: 'PENDING',
  reference: 'ref-abc-123',
  expiresAt: new Date(Date.now() + 600000),
};

describe('Booking Service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('createBooking', () => {
    it('creates booking and locks seats', async () => {
      prisma.trip.findUnique.mockResolvedValue(mockTrip);
      prisma.booking.create.mockResolvedValue(mockBooking);
      redis.lockSeats.mockResolvedValue(true);

      const result = await bookingService.createBooking('user-123', {
        tripId: 'trip-123',
        seatNumbers: [1, 2],
      });

      expect(prisma.booking.create).toHaveBeenCalled();
      expect(redis.lockSeats).toHaveBeenCalledWith('trip-123', [1, 2], 'booking-123', expect.any(Number));
      expect(result).toHaveProperty('totalNaira', 24000);
    });

    it('throws when trip not found', async () => {
      prisma.trip.findUnique.mockResolvedValue(null);
      await expect(bookingService.createBooking('user-123', { tripId: 'bad-id', seatNumbers: [1] }))
        .rejects.toThrow('Trip not found');
    });

    it('throws when trip is cancelled', async () => {
      prisma.trip.findUnique.mockResolvedValue({ ...mockTrip, status: 'CANCELLED' });
      await expect(bookingService.createBooking('user-123', { tripId: 'trip-123', seatNumbers: [1] }))
        .rejects.toThrow('cancelled');
    });

    it('throws when not enough seats', async () => {
      prisma.trip.findUnique.mockResolvedValue({ ...mockTrip, seatsBooked: 29 });
      await expect(bookingService.createBooking('user-123', { tripId: 'trip-123', seatNumbers: [1, 2] }))
        .rejects.toThrow('Not enough seats');
    });

    it('rejects booking and releases if seat lock fails', async () => {
      prisma.trip.findUnique.mockResolvedValue(mockTrip);
      prisma.booking.create.mockResolvedValue(mockBooking);
      prisma.booking.update.mockResolvedValue({});
      redis.lockSeats.mockResolvedValue(false);

      await expect(bookingService.createBooking('user-123', { tripId: 'trip-123', seatNumbers: [1, 2] }))
        .rejects.toThrow('already taken');

      expect(prisma.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'EXPIRED' } })
      );
    });

    it('validates seat numbers against bus capacity', async () => {
      prisma.trip.findUnique.mockResolvedValue(mockTrip);
      await expect(bookingService.createBooking('user-123', { tripId: 'trip-123', seatNumbers: [99] }))
        .rejects.toThrow('does not exist on this bus');
    });

    it('throws if no seats selected', async () => {
      await expect(bookingService.createBooking('user-123', { tripId: 'trip-123', seatNumbers: [] }))
        .rejects.toThrow('at least one seat');
    });
  });

  describe('cancelBooking', () => {
    it('cancels pending booking without refund', async () => {
      prisma.booking.findFirst.mockResolvedValue({ ...mockBooking, status: 'PENDING', payment: null });
      prisma.$transaction.mockResolvedValue([]);

      const result = await bookingService.cancelBooking('booking-123', 'user-123');
      expect(result.refundRequired).toBe(false);
    });

    it('flags refund required when payment was made', async () => {
      prisma.booking.findFirst.mockResolvedValue({
        ...mockBooking,
        status: 'CONFIRMED',
        payment: { status: 'SUCCESS' },
      });
      prisma.$transaction.mockResolvedValue([]);

      const result = await bookingService.cancelBooking('booking-123', 'user-123');
      expect(result.refundRequired).toBe(true);
      expect(result.amountKobo).toBe(2400000);
    });

    it('throws if booking not found', async () => {
      prisma.booking.findFirst.mockResolvedValue(null);
      await expect(bookingService.cancelBooking('bad-id', 'user-123'))
        .rejects.toThrow('Booking not found');
    });

    it('throws if booking already completed', async () => {
      prisma.booking.findFirst.mockResolvedValue({ ...mockBooking, status: 'COMPLETED', payment: null });
      await expect(bookingService.cancelBooking('booking-123', 'user-123'))
        .rejects.toThrow('Cannot cancel a completed booking');
    });
  });
});
