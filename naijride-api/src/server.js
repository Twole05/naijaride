// src/server.js
require('dotenv').config();
const app = require('./app');
const logger = require('./config/logger');
const { connectRedis } = require('./config/redis');
const { prisma } = require('./config/database');

const PORT = process.env.PORT || 3000;

function validateEnvironment() {
  const required = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET'];
  if (process.env.SKIP_STARTUP_CHECKS === 'true') {
    // Allow starting the server locally without a database/redis available.
    // This is useful for frontend development when backend services are not running.
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    required.push(
      'ALLOWED_ORIGINS',
      'FRONTEND_URL',
      'PAYSTACK_SECRET_KEY',
      'PAYSTACK_WEBHOOK_SECRET',
      'TERMII_API_KEY'
    );
  }

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
}

async function bootstrap() {
  try {
    validateEnvironment();

    if (process.env.SKIP_STARTUP_CHECKS === 'true') {
      logger.warn('SKIP_STARTUP_CHECKS=true — skipping DB and Redis connections for local dev');
      app.listen(PORT, () => {
        logger.info(`NaijaRide API running (startup checks skipped) on port ${PORT} [${process.env.NODE_ENV}]`);
      });
      return;
    }

    await prisma.$connect();
    logger.info('PostgreSQL connected');

    await connectRedis();
    logger.info('Redis connected');

    app.listen(PORT, () => {
      logger.info(`NaijaRide API running on port ${PORT} [${process.env.NODE_ENV}]`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

bootstrap();
