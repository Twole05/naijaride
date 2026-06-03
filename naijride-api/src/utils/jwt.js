// src/utils/jwt.js
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;

function signAccessToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' });
}

function verifyToken(token) {
  return jwt.verify(token, SECRET);
}

module.exports = { signAccessToken, signRefreshToken, verifyToken };
