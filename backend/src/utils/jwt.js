import jwt from 'jsonwebtoken';

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET environment variable must be set in production.');
    }
    return 'dev-only-rentease-insecure-secret-change-in-prod';
  }
  return secret;
};

export const generateToken = (userId) => {
  return jwt.sign({ userId }, getSecret(), { expiresIn: '7d' });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, getSecret());
  } catch {
    const err = new Error('Invalid or expired token');
    err.status = 401;
    throw err;
  }
};
