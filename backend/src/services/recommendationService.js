import Listing from '../models/Listing.js';
import SavedListing from '../models/SavedListing.js';
import RecentlyViewed from '../models/RecentlyViewed.js';
import { haversineKm } from '../utils/sanitize.js';

/**
 * Transparent weighted content-based recommendation formula (max 100 pts):
 *  - Budget compatibility: 25 pts
 *  - Location (city/locality) match: 25 pts
 *  - Property type similarity: 15 pts
 *  - Amenity overlap: 20 pts
 *  - Furnishing preference: 10 pts
 *  - Listing freshness (last 30 days): 5 pts
 */
export const scoreListingForProfile = (listing, profile) => {
  const reasons = [];
  let score = 0;

  // 1. Budget (25)
  const budgetMin = profile.budgetMin || 0;
  const budgetMax = profile.budgetMax || 50000;
  if (listing.rent >= budgetMin && listing.rent <= budgetMax) {
    score += 25;
    reasons.push('Within your budget');
  } else if (listing.rent <= budgetMax * 1.15) {
    score += 12;
  }

  // 2. Location (25)
  const cityMatch = profile.cities.has(listing.city?.toLowerCase());
  const localityMatch = profile.localities.has(listing.locality?.toLowerCase());
  if (localityMatch) {
    score += 25;
    reasons.push(`Located in your preferred locality (${listing.locality})`);
  } else if (cityMatch) {
    score += 17;
    reasons.push(`In your preferred city (${listing.city})`);
  }

  // 3. Property type (15)
  if (profile.types.has(listing.type?.toLowerCase())) {
    score += 15;
    reasons.push(`Matches your interest in ${listing.type}`);
  }

  // 4. Amenities (20)
  if (profile.amenities.size > 0 && Array.isArray(listing.amenities)) {
    const matched = listing.amenities.filter((a) => profile.amenities.has(a.toLowerCase()));
    if (matched.length > 0) {
      const overlap = matched.length / profile.amenities.size;
      score += Math.round(Math.min(1, overlap) * 20);
      reasons.push(`Matches ${matched.length} preferred amenit${matched.length === 1 ? 'y' : 'ies'}`);
    }
  } else {
    score += 10; // Neutral cold-start credit
  }

  // 5. Furnishing (10)
  if (
    profile.furnishing &&
    profile.furnishing !== 'any' &&
    listing.furnishing === profile.furnishing
  ) {
    score += 10;
    reasons.push(`${listing.furnishing.replace('-', ' ')} as preferred`);
  } else if (!profile.furnishing || profile.furnishing === 'any') {
    score += 5;
  }

  // 6. Freshness (5)
  const ageDays = (Date.now() - new Date(listing.updatedAt || listing.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays <= 14) {
    score += 5;
  } else if (ageDays <= 45) {
    score += 3;
  }

  // Distance note if reference point available
  if (profile.referenceCoords && listing.location?.coordinates?.length === 2) {
    const dist = haversineKm(
      profile.referenceCoords.lat,
      profile.referenceCoords.lng,
      listing.location.coordinates[1],
      listing.location.coordinates[0]
    );
    if (dist <= 3) {
      reasons.push(`${dist.toFixed(1)} km away`);
    }
  }

  return {
    score: Math.min(100, Math.round(score)),
    reasons: reasons.length > 0 ? reasons : ['Popular active listing'],
  };
};

export const getRecommendationsForUser = async (user, { limit = 8 } = {}) => {
  const candidates = await Listing.find({ status: 'active' })
    .populate('landlordId', 'name isVerified')
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  if (!user) {
    // Cold-start for logged-out users: balanced fresh + diverse cities
    const picked = candidates.slice(0, limit).map((l) => ({
      ...l,
      recommendationScore: null,
      recommendationReasons: ['Recently updated listing across popular cities'],
    }));
    return {
      isPersonalized: false,
      formula: 'Cold-start recency ranking (sign in for personalized recommendations)',
      items: picked,
    };
  }

  const [savedRows, viewedRows] = await Promise.all([
    SavedListing.find({ userId: user._id }).populate('listingId').lean(),
    RecentlyViewed.find({ userId: user._id }).sort({ viewedAt: -1 }).limit(20).populate('listingId').lean(),
  ]);

  const prefs = user.preferences || {};
  const excludedIds = new Set();

  const cities = new Set((prefs.preferredCities || []).map((c) => c.toLowerCase()));
  const localities = new Set((prefs.preferredLocalities || []).map((l) => l.toLowerCase()));
  const types = new Set((prefs.preferredTypes || []).map((t) => t.toLowerCase()));
  const amenities = new Set((prefs.preferredAmenities || []).map((a) => a.toLowerCase()));

  const interactionListings = [];
  for (const s of savedRows) {
    if (s.listingId) {
      excludedIds.add(s.listingId._id.toString());
      interactionListings.push(s.listingId);
    }
  }
  for (const v of viewedRows) {
    if (v.listingId) interactionListings.push(v.listingId);
  }

  let budgetMin = prefs.budgetMin || 0;
  let budgetMax = prefs.budgetMax || 50000;

  if (interactionListings.length > 0) {
    const rents = interactionListings.map((l) => l.rent).filter(Boolean);
    if (rents.length > 0 && !prefs.budgetMax) {
      const avg = rents.reduce((a, b) => a + b, 0) / rents.length;
      budgetMin = Math.max(0, Math.round(avg * 0.65));
      budgetMax = Math.round(avg * 1.35);
    }
    for (const l of interactionListings) {
      if (l.city) cities.add(l.city.toLowerCase());
      if (l.locality) localities.add(l.locality.toLowerCase());
      if (l.type) types.add(l.type.toLowerCase());
      for (const a of l.amenities || []) amenities.add(a.toLowerCase());
    }
  }

  const profile = {
    budgetMin,
    budgetMax,
    cities,
    localities,
    types,
    amenities,
    furnishing: prefs.preferredFurnishing || 'any',
  };

  const hasSignals = interactionListings.length > 0 || cities.size > 0 || types.size > 0 || amenities.size > 0;

  const scored = candidates
    .filter((l) => !excludedIds.has(l._id.toString()))
    .map((listing) => {
      const { score, reasons } = scoreListingForProfile(listing, profile);
      return {
        ...listing,
        recommendationScore: score,
        recommendationReasons: reasons,
      };
    })
    .sort((a, b) => b.recommendationScore - a.recommendationScore)
    .slice(0, limit);

  return {
    isPersonalized: hasSignals,
    formula: 'Weighted content score: Budget 25% + Location 25% + Type 15% + Amenities 20% + Furnishing 10% + Freshness 5%',
    items: scored,
  };
};
