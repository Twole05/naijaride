// src/config/redis.js
const Redis = require('ioredis');
const logger = require('./logger');

let redis;

function getRedis() {
  if (!redis) throw new Error('Redis not initialised — call connectRedis() first');
  return redis;
}

async function connectRedis() {
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: true,
  });

  redis.on('error', (err) => logger.error('Redis error:', err));
  redis.on('reconnecting', () => logger.warn('Redis reconnecting…'));

  await redis.connect();
  return redis;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

async function setEx(key, ttlSeconds, value) {
  return getRedis().setex(key, ttlSeconds, JSON.stringify(value));
}

async function get(key) {
  const raw = await getRedis().get(key);
  return raw ? JSON.parse(raw) : null;
}

async function del(key) {
  return getRedis().del(key);
}

// Seat locking — atomic check-and-set via Lua script
async function lockSeats(tripId, seatNumbers, bookingId, ttl) {
  const keys = seatNumbers.map((s) => `seat:${tripId}:${s}`);
  const multi = getRedis().multi();
  keys.forEach((k) => multi.set(k, bookingId, 'EX', ttl, 'NX'));
  const results = await multi.exec();
  // results[i] is [err, 'OK' | null]
  const allLocked = results.every(([err, res]) => !err && res === 'OK');
  if (!allLocked) {
    // Roll back any that succeeded
    await Promise.all(
      results.map(([, res], i) => (res === 'OK' ? del(keys[i]) : Promise.resolve()))
    );
  }
  return allLocked;
}

async function releaseSeats(tripId, seatNumbers) {
  const keys = seatNumbers.map((s) => `seat:${tripId}:${s}`);
  return getRedis().del(...keys);
}

module.exports = { connectRedis, getRedis, setEx, get, del, lockSeats, releaseSeats };
