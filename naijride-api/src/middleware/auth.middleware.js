// src/middleware/auth.middleware.js
const { verifyToken } = require('../utils/jwt');
const { prisma } = require('../config/database');
const { AppError } = require('./error.middleware');

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = header.split(' ')[1];
    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, phone: true, email: true, role: true, isActive: true, isVerified: true },
    });

    if (!user || !user.isActive) throw new AppError('Account not found or deactivated', 401);

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Not authenticated', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };
}

// Short-hand guards
const requireAdmin = requireRoles('ADMIN');
const requireOperator = requireRoles('OPERATOR', 'ADMIN');
const requireDriver = requireRoles('DRIVER', 'ADMIN');

module.exports = { protect, requireRoles, requireAdmin, requireOperator, requireDriver };
