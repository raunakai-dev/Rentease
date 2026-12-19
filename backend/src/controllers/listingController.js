import Listing from '../models/Listing.js';
import SavedListing from '../models/SavedListing.js';
import RecentlyViewed from '../models/RecentlyViewed.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Report from '../models/Report.js';
import Visit from '../models/Visit.js';
import { uploadListingImages } from '../utils/cloudinary.js';
import { escapeRegex, haversineKm, isValidObjectId, stripHtml } from '../utils/sanitize.js';
import { CITY_GEO, getCityFallbackCoords, normalizeCityAlias } from '../utils/constants.js';
import { getListingPriceIntelligence } from '../services/analyticsService.js';
import {
  notifyAvailabilityChange,
  notifyPriceDrop,
  notifySavedSearchMatches,
} from '../services/notificationService.js';
import { analyticsCache } from '../utils/cache.js';

export const getListings = async (req, res, next) => {
  try {
    const {
      city,
      locality,
      minRent,
      maxRent,
      maxDeposit,
      type,
      furnishing,
      occupancy,
      gender,
      amenities,
      sourceType,
      availableBefore,
      search,
      sort = 'newest',
      page = 1,
      limit = 24,
      neLat,
      neLng,
      swLat,
      swLng,
      lat,
      lng,
      radiusKm,
      featured,
      status = 'active',
    } = req.query;

    const filter = {};
    if (status !== 'all') {
      filter.status = status;
    }

    if (city) {
      const normalized = normalizeCityAlias(city);
      filter.city = { $regex: `^${escapeRegex(normalized)}$`, $options: 'i' };
    }
    if (locality) {
      filter.locality = { $regex: escapeRegex(locality.trim()), $options: 'i' };
    }
    if (minRent || maxRent) {
      filter.rent = {};
      if (minRent !== undefined && minRent !== '') filter.rent.$gte = Number(minRent);
      if (maxRent !== undefined && maxRent !== '') filter.rent.$lte = Number(maxRent);
    }
    if (maxDeposit !== undefined && maxDeposit !== '') {
      filter.securityDeposit = { $lte: Number(maxDeposit) };
    }
    if (type) {
      const typeList = Array.isArray(type) ? type : [type];
      filter.type = typeList.length === 1 ? typeList[0] : { $in: typeList };
    }
    if (furnishing) filter.furnishing = furnishing;
    if (occupancy && occupancy !== 'any') filter.occupancy = { $in: [occupancy, 'any'] };
    if (gender && gender !== 'Any') filter.genderPreference = { $in: [gender, 'Any'] };
    if (sourceType && ['native', 'external', 'demo'].includes(sourceType)) {
      filter.sourceType = sourceType;
    }
    if (availableBefore) {
      const dt = new Date(availableBefore);
      if (!Number.isNaN(dt.getTime())) filter.availableFrom = { $lte: dt };
    }
    if (amenities) {
      const amenityList = Array.isArray(amenities) ? amenities : [amenities];
      const cleanAmenities = amenityList.filter(Boolean);
      if (cleanAmenities.length > 0) filter.amenities = { $all: cleanAmenities };
    }
    if (search && search.trim()) {
      const q = escapeRegex(search.trim().slice(0, 120));
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { locality: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } },
        { address: { $regex: q, $options: 'i' } },
      ];
    }

    // Map bounds filter
    const bounds = [neLat, neLng, swLat, swLng].map(Number);
    if (bounds.every((n) => Number.isFinite(n))) {
      filter.location = {
        $geoWithin: {
          $box: [
            [bounds[3], bounds[2]], // [swLng, swLat]
            [bounds[1], bounds[0]], // [neLng, neLat]
          ],
        },
      };
    }

    // Radius filter using MongoDB 2dsphere $geoWithin $centerSphere
    const refLat = Number(lat);
    const refLng = Number(lng);
    const radius = Number(radiusKm);
    const hasRefPoint = Number.isFinite(refLat) && Number.isFinite(refLng);
    if (hasRefPoint && Number.isFinite(radius) && radius > 0 && radius <= 100 && !filter.location) {
      filter.location = {
        $geoWithin: {
          $centerSphere: [[refLng, refLat], radius / 6378.1],
        },
      };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = featured === 'true' ? 8 : Math.min(200, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    let sortObj = { createdAt: -1 };
    if (sort === 'price-low') sortObj = { rent: 1 };
    else if (sort === 'price-high') sortObj = { rent: -1 };
    else if (sort === 'popular') sortObj = { views: -1 };
    else if (sort === 'updated') sortObj = { updatedAt: -1 };

    const [items, total] = await Promise.all([
      Listing.find(filter)
        .populate('landlordId', 'name phone isVerified')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Listing.countDocuments(filter),
    ]);

    let enriched = items;
    if (hasRefPoint) {
      enriched = items.map((item) => {
        const coords = item.location?.coordinates;
        const distanceKm =
          coords?.length === 2 ? haversineKm(refLat, refLng, coords[1], coords[0]) : null;
        return { ...item, distanceKm };
      });
      if (sort === 'distance') {
        enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      }
    }

    // Backwards-compatible shape: return structured pagination object
    res.json({
      items: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMarketplaceStats = async (req, res, next) => {
  try {
    const [activeTotal, nativeCount, demoCount, externalCount, cityGroups, typeGroups] =
      await Promise.all([
        Listing.countDocuments({ status: 'active' }),
        Listing.countDocuments({ status: 'active', sourceType: 'native' }),
        Listing.countDocuments({ status: 'active', sourceType: 'demo' }),
        Listing.countDocuments({ status: 'active', sourceType: 'external' }),
        Listing.aggregate([
          { $match: { status: 'active' } },
          {
            $group: {
              _id: '$city',
              count: { $sum: 1 },
              avgRent: { $avg: '$rent' },
              minRent: { $min: '$rent' },
            },
          },
          { $sort: { count: -1 } },
        ]),
        Listing.aggregate([
          { $match: { status: 'active' } },
          { $group: { _id: '$type', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
      ]);

    res.json({
      activeTotal,
      nativeCount,
      demoCount,
      externalCount,
      cities: cityGroups.map((c) => ({
        city: c._id,
        count: c.count,
        avgRent: Math.round(c.avgRent || 0),
        minRent: c.minRent || 0,
      })),
      types: typeGroups.map((t) => ({ type: t._id, count: t.count })),
    });
  } catch (err) {
    next(err);
  }
};

export const getListingById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing ID' });
    }

    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('landlordId', 'name phone isVerified visitAvailability')
      .lean();

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Track recently viewed asynchronously for signed-in users
    if (req.userId) {
      RecentlyViewed.findOneAndUpdate(
        { userId: req.userId, listingId: listing._id },
        { viewedAt: new Date() },
        { upsert: true }
      ).catch(() => {});
    }

    // Fetch price intelligence & similar properties
    const [priceIntelligence, similar] = await Promise.all([
      getListingPriceIntelligence(listing),
      Listing.find({
        _id: { $ne: listing._id },
        status: 'active',
        city: listing.city,
        type: listing.type,
      })
        .select('title rent city locality type furnishing images sourceType isDemo areaSqFt amenities availableFrom')
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean(),
    ]);

    res.json({
      ...listing,
      priceIntelligence,
      similarListings: similar,
    });
  } catch (err) {
    next(err);
  }
};

export const compareListings = async (req, res, next) => {
  try {
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(isValidObjectId)
      .slice(0, 4);

    if (rawIds.length === 0) {
      return res.json([]);
    }

    const listings = await Listing.find({ _id: { $in: rawIds } })
      .populate('landlordId', 'name isVerified')
      .lean();

    const withIntel = await Promise.all(
      listings.map(async (l) => ({
        ...l,
        priceIntelligence: await getListingPriceIntelligence(l),
      }))
    );

    res.json(withIntel);
  } catch (err) {
    next(err);
  }
};

export const createListing = async (req, res, next) => {
  try {
    const {
      title,
      description,
      rent,
      securityDeposit,
      maintenanceCharges,
      city,
      locality,
      address,
      lat,
      lng,
      type,
      bedrooms,
      bathrooms,
      areaSqFt,
      furnishing,
      occupancy,
      genderPreference,
      amenities,
      images,
      availableFrom,
      contactNumber,
    } = req.body;

    const uploadedImages = await uploadListingImages(images);
    const normalizedCity = normalizeCityAlias(stripHtml(city || ''));
    const cleanLocality = stripHtml(locality || '');

    let coords = null;
    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      coords = [Number(lng), Number(lat)];
    } else {
      const cityInfo = CITY_GEO[normalizedCity];
      const locMatch = cityInfo?.localities?.find(
        (l) => l.name.toLowerCase() === cleanLocality.toLowerCase()
      );
      const fallback = locMatch || getCityFallbackCoords(normalizedCity);
      coords = [fallback.lng, fallback.lat];
    }

    const listing = new Listing({
      landlordId: req.userId,
      title: stripHtml(title),
      description: stripHtml(description || ''),
      rent: Number(rent),
      securityDeposit: securityDeposit !== undefined ? Number(securityDeposit) : Number(rent) * 2,
      maintenanceCharges: Number(maintenanceCharges || 0),
      city: normalizedCity,
      locality: cleanLocality,
      address: stripHtml(address || `${cleanLocality}, ${normalizedCity}`),
      location: { type: 'Point', coordinates: coords },
      type,
      bedrooms: Number(bedrooms || 1),
      bathrooms: Number(bathrooms || 1),
      areaSqFt: areaSqFt ? Number(areaSqFt) : null,
      furnishing: furnishing || 'semi-furnished',
      occupancy: occupancy || 'any',
      genderPreference: genderPreference || 'Any',
      amenities: Array.isArray(amenities) ? amenities.slice(0, 20) : [],
      images: uploadedImages,
      availableFrom: availableFrom || new Date(),
      contactNumber: stripHtml(contactNumber || req.user?.phone || ''),
      sourceType: 'native',
      sourceName: 'RentEase Direct',
      status: 'active',
      isDemo: false,
    });

    await listing.save();
    analyticsCache.clear();
    notifySavedSearchMatches(listing).catch(() => {});

    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing ID' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (
      listing.landlordId?.toString() !== req.userId &&
      req.user?.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to modify this listing' });
    }

    const oldRent = listing.rent;
    const oldStatus = listing.status;

    const allowedFields = [
      'title',
      'description',
      'rent',
      'securityDeposit',
      'maintenanceCharges',
      'city',
      'locality',
      'address',
      'type',
      'bedrooms',
      'bathrooms',
      'areaSqFt',
      'furnishing',
      'occupancy',
      'genderPreference',
      'amenities',
      'images',
      'availableFrom',
      'contactNumber',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (['rent', 'securityDeposit', 'maintenanceCharges', 'bedrooms', 'bathrooms', 'areaSqFt'].includes(field)) {
          listing[field] = req.body[field] === '' || req.body[field] === null ? null : Number(req.body[field]);
        } else if (field === 'status' && !['active', 'rented', 'unavailable'].includes(req.body[field]) && req.user?.role !== 'admin') {
          // Landlords may only toggle active/rented/unavailable
        } else {
          listing[field] = typeof req.body[field] === 'string' ? stripHtml(req.body[field]) : req.body[field];
        }
      }
    });

    if (Array.isArray(req.body.images)) {
      listing.images = await uploadListingImages(req.body.images);
    }

    await listing.save();
    analyticsCache.clear();

    if (listing.rent < oldRent) {
      notifyPriceDrop(listing, oldRent, listing.rent).catch(() => {});
    }
    if (listing.status !== oldStatus) {
      notifyAvailabilityChange(listing, listing.status).catch(() => {});
    }

    res.json(listing);
  } catch (err) {
    next(err);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing ID' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (
      listing.landlordId?.toString() !== req.userId &&
      req.user?.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }

    const conversations = await Conversation.find({ listingId: listing._id }).select('_id');
    const conversationIds = conversations.map((c) => c._id);

    await Promise.all([
      Listing.findByIdAndDelete(listing._id),
      SavedListing.deleteMany({ listingId: listing._id }),
      RecentlyViewed.deleteMany({ listingId: listing._id }),
      Visit.deleteMany({ listingId: listing._id }),
      Report.deleteMany({ listingId: listing._id }),
      Message.deleteMany({ conversationId: { $in: conversationIds } }),
      Conversation.deleteMany({ listingId: listing._id }),
    ]);

    analyticsCache.clear();
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    next(err);
  }
};

export const saveListing = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing ID' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const existing = await SavedListing.findOne({ userId: req.userId, listingId: listing._id });
    if (existing) {
      await SavedListing.deleteOne({ _id: existing._id });
      return res.json({ message: 'Listing removed from saved', saved: false });
    }

    await SavedListing.create({ userId: req.userId, listingId: listing._id });
    res.status(201).json({ message: 'Listing saved', saved: true });
  } catch (err) {
    next(err);
  }
};

export const reportListing = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing ID' });
    }
    const { reason, details } = req.body;
    const validReasons = ['fake_listing', 'incorrect_price', 'already_rented', 'scam', 'duplicate', 'other'];
    if (!validReasons.includes(reason)) {
      return res.status(400).json({ message: 'Please select a valid report reason' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const report = await Report.create({
      listingId: listing._id,
      reportedBy: req.userId || null,
      reason,
      details: stripHtml(details || '').slice(0, 1000),
    });

    res.status(201).json({ message: 'Report submitted for review', report });
  } catch (err) {
    next(err);
  }
};
