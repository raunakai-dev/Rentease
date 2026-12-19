import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select(
      '_id name email role phone isVerified preferences visitAvailability'
    );

    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists' });
    }

    req.userId = user._id.toString();
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).select(
        '_id name email role phone isVerified preferences visitAvailability'
      );
      if (user) {
        req.userId = user._id.toString();
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

export const errorHandler = (err, req, res, _next) => {
  // Structured error mapping
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier format' });
  }
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: details[0] || 'Validation failed', details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with this unique value already exists' });
  }
  if (err.name === 'ZodError') {
    return res.status(400).json({
      message: 'Invalid request data',
      details: err.issues?.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }
  return res.status(status).json({
    message: status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
  });
};
