// src/__tests__/integration/api.test.js
const request = require('supertest');
const app = require('../../app');
const { prisma } = require('../../config/database');
const { signAccessToken } = require('../../utils/jwt');
const redis = require('../../config/redis');

// Helper: generate a token for a test user
function makeToken(userId, role = 'PASSENGER') {
  return signAccessToken({ userId, role });
}

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase('API Integration Tests', () => {
  let passengerToken, operatorToken;
  let testPassenger, testOperator, testOperatorProfile;
  let testCity1, testCity2, testRoute, testBus, testTrip;

  // ── Setup ──────────────────────────────────────────────────────────────────
  beforeAll(async () => {
    // Create test users
    testPassenger = await prisma.user.create({
      data: { phone: '+23480' + Date.now().toString().slice(-8), firstName: 'Test', lastName: 'Passenger', role: 'PASSENGER', isVerified: true },
    });
    const opUser = await prisma.user.create({
      data: { phone: '+23481' + Date.now().toString().slice(-8), firstName: 'Test', lastName: 'Operator', role: 'OPERATOR', isVerified: true },
    });
    testOperator = opUser;
    testOperatorProfile = await prisma.operator.create({
      data: { userId: opUser.id, companyName: 'Test Transport', rcNumber: 'RC' + Date.now(), address: '1 Test St', isVerified: true },
    });

    passengerToken = makeToken(testPassenger.id, 'PASSENGER');
    operatorToken = makeToken(testOperator.id, 'OPERATOR');

    // Seed cities, route, bus, trip
    testCity1 = await prisma.city.create({ data: { name: 'TestCity1_' + Date.now(), state: 'Lagos', lat: 6.52, lng: 3.38 } });
    testCity2 = await prisma.city.create({ data: { name: 'TestCity2_' + Date.now(), state: 'FCT', lat: 9.07, lng: 7.39 } });
    testRoute = await prisma.route.create({ data: { fromCityId: testCity1.id, toCityId: testCity2.id, distanceKm: 767, durationMins: 660 } });
    testBus = await prisma.bus.create({ data: { operatorId: testOperatorProfile.id, plateNumber: 'TST-' + Date.now(), model: 'Test Bus', capacity: 30 } });
    const dep = new Date(Date.now() + 86400000);
    const arr = new Date(dep.getTime() + 660 * 60000);
    testTrip = await prisma.trip.create({
      data: { routeId: testRoute.id, operatorId: testOperatorProfile.id, busId: testBus.id, departureTime: dep, arrivalTime: arr, priceKobo: 1200000, seatsTotal: 30 },
    });
  });

  afterAll(async () => {
    // Cleanup in dependency order
    await prisma.tripTracking.deleteMany({ where: { tripId: testTrip?.id } });
    await prisma.booking.deleteMany({ where: { tripId: testTrip?.id } });
    await prisma.trip.deleteMany({ where: { id: testTrip?.id } });
    await prisma.bus.deleteMany({ where: { id: testBus?.id } });
    await prisma.route.deleteMany({ where: { id: testRoute?.id } });
    await prisma.city.deleteMany({ where: { id: { in: [testCity1?.id, testCity2?.id] } } });
    await prisma.operator.deleteMany({ where: { id: testOperatorProfile?.id } });
    await prisma.user.deleteMany({ where: { id: { in: [testPassenger?.id, testOperator?.id] } } });
    await prisma.$disconnect();
  });

  // ── Health ─────────────────────────────────────────────────────────────────
  describe('GET /health', () => {
    it('returns 200 with status ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // ── Auth ───────────────────────────────────────────────────────────────────
  describe('POST /api/v1/auth/send-otp', () => {
    it('returns 200 for valid Nigerian number', async () => {
      const res = await request(app).post('/api/v1/auth/send-otp').send({ phone: '+2348099999999' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('returns 422 for invalid phone', async () => {
      const res = await request(app).post('/api/v1/auth/send-otp').send({ phone: '12345' });
      expect(res.status).toBe(422);
    });
  });

  // ── Routes ─────────────────────────────────────────────────────────────────
  describe('GET /api/v1/routes/cities', () => {
    it('returns cities list publicly', async () => {
      const res = await request(app).get('/api/v1/routes/cities');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/routes', () => {
    it('returns routes list publicly', async () => {
      const res = await request(app).get('/api/v1/routes');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ── Trips ──────────────────────────────────────────────────────────────────
  describe('GET /api/v1/trips/search', () => {
    it('returns trips for valid search', async () => {
      const date = new Date(testTrip.departureTime).toISOString().split('T')[0];
      const res = await request(app)
        .get('/api/v1/trips/search')
        .query({ fromCityId: testCity1.id, toCityId: testCity2.id, date });
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('returns 400 when missing params', async () => {
      const res = await request(app).get('/api/v1/trips/search').query({ fromCityId: testCity1.id });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/trips/:id', () => {
    it('returns trip details', async () => {
      const res = await request(app).get(`/api/v1/trips/${testTrip.id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testTrip.id);
      expect(res.body.data).toHaveProperty('seatsAvailable');
      expect(res.body.data).toHaveProperty('priceNaira');
    });

    it('returns 404 for unknown trip', async () => {
      const res = await request(app).get('/api/v1/trips/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });
  });

  // ── Users ──────────────────────────────────────────────────────────────────
  describe('GET /api/v1/users/me', () => {
    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/v1/users/me');
      expect(res.status).toBe(401);
    });

    it('returns user profile with valid token', async () => {
      const res = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testPassenger.id);
    });
  });

  // ── Bookings ───────────────────────────────────────────────────────────────
  describe('POST /api/v1/bookings', () => {
    it('creates booking and locks seats', async () => {
      redis.lockSeats.mockResolvedValue(true);

      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ tripId: testTrip.id, seatNumbers: [3, 4] });

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.seatNumbers).toEqual([3, 4]);
      expect(res.body.data).toHaveProperty('expiresInSeconds');
    });

    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/v1/bookings').send({ tripId: testTrip.id, seatNumbers: [5] });
      expect(res.status).toBe(401);
    });

    it('returns 409 when seats are locked', async () => {
      redis.lockSeats.mockResolvedValue(false);

      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ tripId: testTrip.id, seatNumbers: [1, 2] });

      expect(res.status).toBe(409);
    });
  });

  // ── Operator dashboard ─────────────────────────────────────────────────────
  describe('GET /api/v1/operators/dashboard', () => {
    it('returns dashboard stats for operator', async () => {
      const res = await request(app)
        .get('/api/v1/operators/dashboard')
        .set('Authorization', `Bearer ${operatorToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('stats');
      expect(res.body.data.stats).toHaveProperty('totalTrips');
    });

    it('returns 403 for passenger', async () => {
      const res = await request(app)
        .get('/api/v1/operators/dashboard')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(res.status).toBe(403);
    });
  });

  // ── Payments ───────────────────────────────────────────────────────────────
  describe('POST /api/v1/payments/webhook', () => {
    it('rejects invalid signature', async () => {
      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set('x-paystack-signature', 'bad-sig')
        .set('Content-Type', 'application/json')
        .send(Buffer.from(JSON.stringify({ event: 'charge.success' })));
      expect(res.status).toBe(401);
    });
  });
});
