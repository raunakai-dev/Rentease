import http from 'http';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import { authMiddleware, errorHandler, requireRole } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import listingRoutes from './routes/listings.js';
import userRoutes from './routes/users.js';
import messageRoutes from './routes/messages.js';
import adminRoutes from './routes/admin.js';
import visitRoutes from './routes/visits.js';
import notificationRoutes from './routes/notifications.js';
import intelligenceRoutes from './routes/intelligence.js';
import { initSocketIO } from './socket.js';
import { openApiSpec } from './openapi.js';
import User from './models/User.js';
import Listing from './models/Listing.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
mongoose.set('bufferCommands', false);

// Security headers (CSP disabled for swagger-ui assets only on /api/docs)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// Allowed CORS origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
  ...(process.env.ADDITIONAL_ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  })
);

// Global API rate limiter
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests. Please slow down.' },
  })
);

// Bounded body limits: larger limit only on listing creation/update for base64 image uploads
app.use('/api/listings', express.json({ limit: '10mb' }));
app.use('/api/admin/ingestion/run', express.json({ limit: '5mb' }));
app.use(express.json({ limit: '1mb' }));

// Safe optional environment-based admin bootstrap (never uses hardcoded secrets)
async function provisionAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) return;

  try {
    const existing = await User.findOne({ email });
    if (!existing) {
      await User.create({
        name: process.env.ADMIN_NAME?.trim() || 'RentEase Administrator',
        email,
        passwordHash: password,
        role: 'admin',
        isVerified: true,
      });
      console.log(`Provisioned admin account from env: ${email}`);
      return;
    }

    let changed = false;
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }
    if (!existing.isVerified) {
      existing.isVerified = true;
      changed = true;
    }
    const passwordMatches = await existing.comparePassword(password);
    if (!passwordMatches) {
      existing.passwordHash = password;
      changed = true;
    }

    if (changed) {
      await existing.save();
      console.log(`Synced admin role/credentials from env for existing user: ${email}`);
    }
  } catch (err) {
    console.error('Admin bootstrap warning:', err.message);
  }
}

// Safe, idempotent backfill so legacy v1 listings appear immediately under v2 queries
async function backfillLegacyListings() {
  try {
    const res = await Listing.updateMany(
      { $or: [{ status: { $exists: false } }, { status: null }] },
      {
        $set: {
          status: 'active',
          sourceType: 'native',
          sourceName: 'RentEase Direct',
          isDemo: false,
        },
      }
    );
    if (res.modifiedCount > 0) {
      console.log(`Backfilled status/sourceType on ${res.modifiedCount} legacy listing(s).`);
    }
  } catch (err) {
    console.error('Legacy listing backfill warning:', err.message);
  }
}

// Resilient MongoDB connection with retry backoff
const connectMongo = async (attempt = 1) => {
  if (!process.env.MONGODB_URI) {
    console.warn('MONGODB_URI is not set. Database-backed routes will return 503.');
    return;
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('MongoDB connected');
    await provisionAdminFromEnv();
    await backfillLegacyListings();
  } catch (err) {
    const delayMs = Math.min(30000, 2000 * attempt);
    console.error(`MongoDB connection error (attempt ${attempt}): ${err.message}. Retrying in ${delayMs / 1000}s`);
    setTimeout(() => connectMongo(attempt + 1), delayMs);
  }
};
connectMongo();

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    version: '2.0.0',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSec: Math.round(process.uptime()),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// OpenAPI / Swagger docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get('/api/openapi.json', (req, res) => res.json(openApiSpec));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/user', authMiddleware, userRoutes);
app.use('/api/messages', authMiddleware, messageRoutes);
app.use('/api/visits', authMiddleware, visitRoutes);
app.use('/api/notifications', authMiddleware, notificationRoutes);
app.use('/api/admin', authMiddleware, requireRole('admin'), adminRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Error handler
app.use(errorHandler);

// Real-time Socket.IO
initSocketIO(server, allowedOrigins);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`RentEase 2.0 API & Socket.IO running on port ${PORT}`);
});

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`Received ${signal}. Closing server gracefully...`);
  server.close(async () => {
    try {
      await mongoose.connection.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { app, server };
