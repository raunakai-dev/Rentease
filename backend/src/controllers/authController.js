limport mongoose from 'mongoose';
import { z } from 'zod';
import User from '../models/User.js';
import { generateToken } from '../utils/jwt.js';

const ensureDatabaseReady = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ message: 'Database is not connected. Please try again shortly.' });
  return false;
};

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['tenant', 'landlord']),
  phone: z.string().trim().max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  isVerified: Boolean(user.isVerified),
  preferences: user.preferences || {},
  visitAvailability: user.visitAvailability || {
    days: [1, 2, 3, 4, 5, 6],
    slots: ['10:00', '12:00', '15:00', '17:00'],
  },
});

export const signup = async (req, res, next) => {
  try {
    if (!ensureDatabaseReady(res)) return;
    const data = signupSchema.parse(req.body);
    const normalizedEmail = data.email.toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const user = new User({
      name: data.name,
      email: normalizedEmail,
      passwordHash: data.password,
      role: data.role,
      phone: data.phone || '',
    });

    await user.save();
    const token = generateToken(user._id);

    res.status(201).json({ token, user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    if (!ensureDatabaseReady(res)) return;
    const data = loginSchema.parse(req.body);

    const user = await User.findOne({ email: data.email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(data.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);
    res.json({ token, user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    if (!ensureDatabaseReady(res)) return;
    res.json({ user: formatUser(req.user) });
  } catch (err) {
    next(err);
  }
};
