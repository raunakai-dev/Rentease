import express from 'express';
import Listing from '../models/Listing.js';
import SavedListing from '../models/SavedListing.js';
import RecentlyViewed from '../models/RecentlyViewed.js';
import SavedSearch from '../models/SavedSearch.js';
import Conversation from '../models/Conversation.js';
import Visit from '../models/Visit.js';
import User from '../models/User.js';
import { isValidObjectId, stripHtml } from '../utils/sanitize.js';

const router = express.Router();

// Landlord's listings + aggregated metrics
router.get('/listings', async (req, res, next) => {
  try {
    const listings = await Listing.find({ landlordId: req.userId }).sort({ createdAt: -1 }).lean();
    const listingIds = listings.map((l) => l._id);

    const [saveCounts, inquiryCounts, visitCounts] = await Promise.all([
      SavedListing.aggregate([
        { $match: { listingId: { $in: listingIds } } },
        { $group: { _id: '$listingId', count: { $sum: 1 } } },
      ]),
      Conversation.aggregate([
        { $match: { listingId: { $in: listingIds } } },
        { $group: { _id: '$listingId', count: { $sum: 1 } } },
      ]),
      Visit.aggregate([
        { $match: { listingId: { $in: listingIds } } },
        { $group: { _id: '$listingId', count: { $sum: 1 } } },
      ]),
    ]);

    const saveMap = Object.fromEntries(saveCounts.map((x) => [x._id.toString(), x.count]));
    const inqMap = Object.fromEntries(inquiryCounts.map((x) => [x._id.toString(), x.count]));
    const visMap = Object.fromEntries(visitCounts.map((x) => [x._id.toString(), x.count]));

    const enriched = listings.map((l) => ({
      ...l,
      savesCount: saveMap[l._id.toString()] || 0,
      inquiriesCount: inqMap[l._id.toString()] || 0,
      visitsCount: visMap[l._id.toString()] || 0,
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// Tenant saved listings
router.get('/saved', async (req, res, next) => {
  try {
    const saved = await SavedListing.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .populate('listingId')
      .lean();
    const listings = saved.map((s) => s.listingId).filter(Boolean);
    res.json(listings);
  } catch (err) {
    next(err);
  }
});

// Recently viewed listings
router.get('/recently-viewed', async (req, res, next) => {
  try {
    const rows = await RecentlyViewed.find({ userId: req.userId })
      .sort({ viewedAt: -1 })
      .limit(12)
      .populate('listingId')
      .lean();
    res.json(rows.map((r) => r.listingId).filter(Boolean));
  } catch (err) {
    next(err);
  }
});

// Saved searches & alerts
router.get('/saved-searches', async (req, res, next) => {
  try {
    const searches = await SavedSearch.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(searches);
  } catch (err) {
    next(err);
  }
});

router.post('/saved-searches', async (req, res, next) => {
  try {
    const { name, filters, priceAlertEnabled = true } = req.body;
    if (!name?.trim() || !filters || typeof filters !== 'object') {
      return res.status(400).json({ message: 'Search name and filters are required' });
    }
    const created = await SavedSearch.create({
      userId: req.userId,
      name: stripHtml(name).slice(0, 100),
      filters,
      priceAlertEnabled: Boolean(priceAlertEnabled),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-searches/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid saved search ID' });
    }
    await SavedSearch.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    res.json({ message: 'Saved search removed' });
  } catch (err) {
    next(err);
  }
});

// Update user profile, preferences & landlord visit availability
router.put('/preferences', async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (req.body.name) user.name = stripHtml(req.body.name).slice(0, 120);
    if (req.body.phone !== undefined) user.phone = stripHtml(req.body.phone).slice(0, 20);
    if (req.body.preferences && typeof req.body.preferences === 'object') {
      user.preferences = { ...user.preferences?.toObject?.(), ...req.body.preferences };
    }
    if (req.body.visitAvailability && typeof req.body.visitAvailability === 'object') {
      user.visitAvailability = req.body.visitAvailability;
    }

    await user.save();
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isVerified: user.isVerified,
      preferences: user.preferences,
      visitAvailability: user.visitAvailability,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
