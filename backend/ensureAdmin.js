import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';

dotenv.config();

/**
 * Safe environment-driven administrator provisioning.
 * Never uses hardcoded default passwords in production.
 */
const ensureAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME?.trim() || 'RentEase Administrator';

    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is required.');
    }
    if (!email || !password || password.length < 10) {
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 characters) in environment variables.');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const existing = await User.findOne({ email });
    if (existing) {
      existing.role = 'admin';
      existing.name = name;
      existing.isVerified = true;
      existing.passwordHash = password;
      await existing.save();
      console.log(`Updated admin account: ${email}`);
    } else {
      await User.create({
        name,
        email,
        passwordHash: password,
        role: 'admin',
        isVerified: true,
      });
      console.log(`Created admin account: ${email}`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Could not provision admin account:', err.message);
    process.exit(1);
  }
};

ensureAdmin();
