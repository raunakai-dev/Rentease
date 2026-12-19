import express from 'express';
import rateLimit from 'express-rate-limit';
import Listing from '../models/Listing.js';
import { optionalAuth } from '../middleware/auth.js';
import {
  buildSafeListingFilterFromParsed,
  parseNaturalLanguageSearch,
} from '../services/aiSearchService.js';
import { getRecommendationsForUser } from '../services/recommendationService.js';
import { getMarketAnalytics } from '../services/analyticsService.js';
import { poiCache } from '../utils/cache.js';
import { haversineKm } from '../utils/sanitize.js';

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { message: 'Too many AI search requests. Please wait a moment.' },
});

// Natural-language AI property search (Gemini optional + deterministic fallback)
router.post('/ai-search', aiLimiter, async (req, res, next) => {
  try {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const parsed = await parseNaturalLanguageSearch(query);
    const mongoFilter = buildSafeListingFilterFromParsed(parsed);

    const listings = await Listing.find(mongoFilter)
      .populate('landlordId', 'name isVerified')
      .sort({ updatedAt: -1 })
      .limit(40)
      .lean();

    // Rank matching listings softly using preferred amenities + reference distance
    const prefAmenities = new Set((parsed.preferredAmenities || []).map((a) => a.toLowerCase()));
    const scored = listings.map((l) => {
      let matchBoost = 0;
      for (const a of l.amenities || []) {
        if (prefAmenities.has(a.toLowerCase())) matchBoost += 10;
      }
      let distanceKm = null;
      if (parsed.referenceCoords && l.location?.coordinates?.length === 2) {
        distanceKm = haversineKm(
          parsed.referenceCoords.lat,
          parsed.referenceCoords.lng,
          l.location.coordinates[1],
          l.location.coordinates[0]
        );
        if (parsed.radiusKm && distanceKm <= parsed.radiusKm) matchBoost += 20;
      }
      return { ...l, matchBoost, distanceKm };
    });

    const filteredByRadius =
      parsed.radiusKm && parsed.referenceCoords
        ? scored.filter((l) => l.distanceKm !== null && l.distanceKm <= parsed.radiusKm)
        : scored;

    filteredByRadius.sort((a, b) => b.matchBoost - a.matchBoost);

    res.json({
      query,
      parsed,
      totalMatches: filteredByRadius.length,
      items: filteredByRadius,
    });
  } catch (err) {
    next(err);
  }
});

// Personalized content-based recommendations
router.get('/recommendations', optionalAuth, async (req, res, next) => {
  try {
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 8));
    const data = await getRecommendationsForUser(req.user || null, { limit });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Market rental analytics
router.get('/analytics/market', async (req, res, next) => {
  try {
    const includeDemo = req.query.includeDemo === 'true';
    const city = req.query.city ? String(req.query.city).trim() : null;
    const data = await getMarketAnalytics({ includeDemo, city });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Nearby OpenStreetMap POIs (cached, strict timeout, no fabricated places)
router.get('/pois', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ message: 'Valid lat and lng are required' });
  }

  const key = `pois:${lat.toFixed(3)}:${lng.toFixed(3)}`;
  const cached = poiCache.get(key);
  if (cached) return res.json({ ...cached, cached: true });

  const overpassQuery = `[out:json][timeout:6];(node["amenity"~"hospital|pharmacy|school|college|university|restaurant"](around:1500,${lat},${lng});node["shop"="supermarket"](around:1500,${lat},${lng});node["leisure"="fitness_centre"](around:1500,${lat},${lng});node["railway"~"station|subway_entrance"](around:2500,${lat},${lng});node["highway"="bus_stop"](around:1000,${lat},${lng}););out body 25;`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'RentEase-Educational-Marketplace/2.0',
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: controller.signal,
    });

    if (!response.ok) {
      return res.json({
        available: false,
        items: [],
        note: 'OpenStreetMap Overpass service is temporarily unavailable. Straight-line map view remains available.',
      });
    }

    const data = await response.json();
    const items = (data.elements || [])
      .filter((el) => el.tags?.name && el.lat && el.lon)
      .map((el) => ({
        id: el.id,
        name: el.tags.name,
        category:
          el.tags.amenity ||
          el.tags.shop ||
          el.tags.leisure ||
          el.tags.railway ||
          el.tags.highway ||
          'place',
        lat: el.lat,
        lng: el.lon,
        straightLineKm: haversineKm(lat, lng, el.lat, el.lon),
      }))
      .sort((a, b) => a.straightLineKm - b.straightLineKm)
      .slice(0, 15);

    const payload = {
      available: true,
      items,
      distanceType: 'straight-line (Haversine approximation)',
      attribution: '© OpenStreetMap contributors',
    };
    poiCache.set(key, payload);
    return res.json({ ...payload, cached: false });
  } catch {
    return res.json({
      available: false,
      items: [],
      note: 'Could not reach Overpass API within timeout. No nearby places were invented.',
    });
  } finally {
    clearTimeout(timeout);
  }
});

export default router;
