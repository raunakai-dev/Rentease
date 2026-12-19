import express from 'express';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Listing from '../models/Listing.js';
import Message from '../models/Message.js';
import SavedListing from '../models/SavedListing.js';
import User from '../models/User.js';
import Report from '../models/Report.js';
import AuditLog from '../models/AuditLog.js';
import IngestionLog from '../models/IngestionLog.js';
import Visit from '../models/Visit.js';
import { generateDemoListings } from '../etl/adapters/demoAdapter.js';
import { parseCsvRecords, parseJsonRecords } from '../etl/adapters/jsonCsvAdapter.js';
import { runIngestionPipeline } from '../etl/pipeline.js';
import { createNotification } from '../services/notificationService.js';
import { isValidObjectId } from '../utils/sanitize.js';
import { analyticsCache } from '../utils/cache.js';

const router = express.Router();

const logAudit = async (req, action, targetType, targetId, summary, metadata = {}) => {
  await AuditLog.create({
    actorId: req.userId,
    actorRole: req.user?.role || 'admin',
    action,
    targetType,
    targetId: targetId ? String(targetId) : null,
    summary,
    metadata,
  }).catch(() => {});
};

const deleteListingsByIds = async (listingIds) => {
  if (!listingIds.length) return;
  const conversations = await Conversation.find({ listingId: { $in: listingIds } }).select('_id');
  const conversationIds = conversations.map((c) => c._id);

  await Promise.all([
    Message.deleteMany({ conversationId: { $in: conversationIds } }),
    Conversation.deleteMany({ listingId: { $in: listingIds } }),
    SavedListing.deleteMany({ listingId: { $in: listingIds } }),
    Visit.deleteMany({ listingId: { $in: listingIds } }),
    Report.deleteMany({ listingId: { $in: listingIds } }),
    Listing.deleteMany({ _id: { $in: listingIds } }),
  ]);
  analyticsCache.clear();
};

// Platform stats & health
router.get('/stats', async (req, res, next) => {
  try {
    const [
      users,
      tenants,
      landlords,
      admins,
      listings,
      activeListings,
      pendingListings,
      demoListings,
      staleListings,
      savedListings,
      openReports,
      visits,
      lastSync,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'tenant' }),
      User.countDocuments({ role: 'landlord' }),
      User.countDocuments({ role: 'admin' }),
      Listing.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
      Listing.countDocuments({ status: 'pending' }),
      Listing.countDocuments({ isDemo: true }),
      Listing.countDocuments({ status: 'stale' }),
      SavedListing.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Visit.countDocuments(),
      IngestionLog.findOne().sort({ startedAt: -1 }).lean(),
    ]);

    res.json({
      users,
      tenants,
      landlords,
      admins,
      listings,
      activeListings,
      pendingListings,
      demoListings,
      staleListings,
      savedListings,
      openReports,
      visits,
      lastSync,
      health: {
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        uptimeSec: Math.round(process.uptime()),
        aiConfigured: Boolean(process.env.GEMINI_API_KEY),
        cloudinaryConfigured: Boolean(
          process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY
        ),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Users
router.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 50);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/verify', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isVerified: Boolean(req.body.isVerified) } },
      { new: true }
    ).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    await logAudit(req, 'USER_VERIFY_TOGGLE', 'User', user._id, `Set verified=${user.isVerified} for ${user.email}`);
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
    if (req.params.id === req.userId) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const ownedListings = await Listing.find({ landlordId: user._id }).select('_id');
    await deleteListingsByIds(ownedListings.map((l) => l._id));

    const conversations = await Conversation.find({
      $or: [{ tenantId: user._id }, { landlordId: user._id }],
    }).select('_id');
    const conversationIds = conversations.map((c) => c._id);

    await Promise.all([
      Message.deleteMany({ conversationId: { $in: conversationIds } }),
      Conversation.deleteMany({ _id: { $in: conversationIds } }),
      SavedListing.deleteMany({ userId: user._id }),
      User.findByIdAndDelete(user._id),
    ]);

    await logAudit(req, 'USER_DELETE', 'User', user._id, `Deleted user ${user.email}`);
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
});

// Listings moderation
router.get('/listings', async (req, res, next) => {
  try {
    const { status, sourceType, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (sourceType) filter.sourceType = sourceType;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { locality: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Number(limit) || 50);

    const [items, total] = await Promise.all([
      Listing.find(filter)
        .populate('landlordId', 'name email role isVerified')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Listing.countDocuments(filter),
    ]);
    res.json({ items, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1 });
  } catch (err) {
    next(err);
  }
});

router.patch('/listings/:id/moderate', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
    const { status, verificationStatus } = req.body;
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (status && ['active', 'pending', 'rejected', 'rented', 'unavailable', 'stale'].includes(status)) {
      listing.status = status;
    }
    if (verificationStatus && ['unverified', 'pending', 'verified'].includes(verificationStatus)) {
      listing.verificationStatus = verificationStatus;
    }
    await listing.save();
    analyticsCache.clear();

    if (listing.landlordId && (status === 'active' || status === 'rejected')) {
      await createNotification({
        userId: listing.landlordId,
        type: status === 'active' ? 'listing_approved' : 'listing_rejected',
        title: `Listing ${status}: ${listing.title}`,
        body:
          status === 'active'
            ? 'Your listing is now live on RentEase.'
            : 'Your listing was rejected during moderation review.',
        link: `/listings/${listing._id}`,
      });
    }

    await logAudit(
      req,
      'LISTING_MODERATE',
      'Listing',
      listing._id,
      `Moderated "${listing.title}" -> status=${listing.status}, verification=${listing.verificationStatus}`
    );

    res.json(listing);
  } catch (err) {
    next(err);
  }
});

router.delete('/listings/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    await deleteListingsByIds([listing._id]);
    await logAudit(req, 'LISTING_DELETE', 'Listing', listing._id, `Deleted listing "${listing.title}"`);
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    next(err);
  }
});

// Reports
router.get('/reports', async (req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('listingId', 'title city locality status sourceType')
      .populate('reportedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(reports);
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
    const { status, resolutionNote } = req.body;
    if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid report status' });
    }
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { $set: { status, resolutionNote: resolutionNote || '', resolvedBy: req.userId } },
      { new: true }
    );
    if (!report) return res.status(404).json({ message: 'Report not found' });
    await logAudit(req, 'REPORT_UPDATE', 'Report', report._id, `Updated report status to ${status}`);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

// Ingestion logs & manual trigger
router.get('/ingestion/logs', async (req, res, next) => {
  try {
    const logs = await IngestionLog.find().sort({ startedAt: -1 }).limit(30).lean();
    const qualityBreakdown = await Listing.aggregate([
      { $group: { _id: '$dataQualityStatus', count: { $sum: 1 } } },
    ]);
    const sourceBreakdown = await Listing.aggregate([
      { $group: { _id: '$sourceType', count: { $sum: 1 } } },
    ]);
    res.json({ logs, qualityBreakdown, sourceBreakdown });
  } catch (err) {
    next(err);
  }
});

router.post('/ingestion/run', async (req, res, next) => {
  try {
    const { adapterType = 'demo', sourceName, csvText, jsonPayload, count = 720 } = req.body || {};

    let rawRecords = [];
    let resolvedName = sourceName || 'Manual Sync';
    if (adapterType === 'demo') {
      rawRecords = generateDemoListings(Math.min(1000, Math.max(10, Number(count) || 720)));
      resolvedName = 'RentEase Curated Demo Dataset (28 Cities)';
    } else if (adapterType === 'csv' && csvText) {
      rawRecords = parseCsvRecords(csvText, resolvedName);
    } else if (adapterType === 'json' && jsonPayload) {
      rawRecords = parseJsonRecords(jsonPayload, resolvedName);
    } else {
      return res.status(400).json({ message: 'Provide valid adapterType (demo, csv, json) and payload.' });
    }

    const log = await runIngestionPipeline({
      sourceName: resolvedName,
      adapterType,
      rawRecords,
      trigger: 'manual',
      triggeredBy: req.userId,
    });

    await logAudit(
      req,
      'ETL_RUN',
      'IngestionLog',
      log._id,
      `Ran ${adapterType} ETL: created=${log.created}, updated=${log.updated}, dupes=${log.duplicates}, failed=${log.failed}`
    );

    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
});

// Audit logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

export default router;
