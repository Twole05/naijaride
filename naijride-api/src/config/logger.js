// src/config/logger.js
const pino = require('pino');

let usePrettyLogs = process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test';

if (usePrettyLogs) {
  try {
    require.resolve('pino-pretty');
  } catch {
    usePrettyLogs = false;
  }
}

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: usePrettyLogs
    ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } }
    : undefined,
});

module.exports = logger;
