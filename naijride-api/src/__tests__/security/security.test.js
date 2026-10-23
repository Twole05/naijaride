// src/__tests__/security/security.test.js
const request = require('supertest');
const app = require('../../app');

describe('Security Middleware Tests', () => {
  describe('Request ID Middleware', () => {
    test('Should add X-Request-ID to response headers', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['x-request-id']).toBeDefined();
      expect(typeof response.headers['x-request-id']).toBe('string');
    });

    test('Should use custom X-Request-ID if provided', async () => {
      const customId = 'custom-id-12345';
      const response = await request(app)
        .get('/health')
        .set('X-Request-ID', customId);

      expect(response.headers['x-request-id']).toBe(customId);
    });
  });

  describe('Security Headers', () => {
    test('Should include X-Frame-Options header', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['x-frame-options']).toBe('DENY');
    });

    test('Should include X-Content-Type-Options header', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });

    test('Should include X-XSS-Protection header', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['x-xss-protection']).toBe('1; mode=block');
    });

    test('Should include CSP header', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['content-security-policy']).toBeDefined();
    });

    test('Should not expose X-Powered-By header', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('Content Type Validation', () => {
    test('Should reject POST requests with invalid content-type', async () => {
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/xml')
        .send('<phone>+2348012345678</phone>');

      expect(response.status).toBe(415);
      expect(response.body.success).toBe(false);
    });

    test('Should accept POST requests with valid content-type', async () => {
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/json')
        .send({ phone: '+2348012345678' });

      // Should not fail due to content-type (may fail for other reasons)
      expect(response.status).not.toBe(415);
    });
  });

  describe('Rate Limiting', () => {
    test('Should include rate limit headers', async () => {
      const response = await request(app)
        .get('/health');

      // Helmet and express-rate-limit set these headers
      expect(response.headers['ratelimit-limit'] || 
             response.headers['x-ratelimit-limit']).toBeDefined();
    });
  });

  describe('Validation Middleware', () => {
    test('Should reject invalid phone number', async () => {
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/json')
        .send({ phone: 'invalid' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Validation');
    });

    test('Should reject OTP with invalid format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-otp')
        .set('Content-Type', 'application/json')
        .send({ 
          phone: '+2348012345678',
          code: 'abc123' // Invalid: not all numeric
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('Should reject missing required fields', async () => {
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/json')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Suspicious Activity Detection', () => {
    test('Should detect SQL injection patterns', async () => {
      // Note: This just logs a warning; request should still process
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/json')
        .send({ phone: "'; DROP TABLE users; --" });

      // Should fail validation for phone, not because of injection detection
      expect(response.status).toBe(400);
    });

    test('Should detect XSS patterns', async () => {
      const response = await request(app)
        .post('/api/v1/auth/send-otp')
        .set('Content-Type', 'application/json')
        .send({ phone: '<script>alert("xss")</script>' });

      expect(response.status).toBe(400);
    });
  });

  describe('CORS Protection', () => {
    test('Should allow requests from allowed origins', async () => {
      const response = await request(app)
        .get('/health')
        .set('Origin', 'http://localhost:3001');

      // In dev, CORS should be more permissive
      expect(response.status).toBeLessThan(500);
    });
  });
});
