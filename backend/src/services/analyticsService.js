import Listing from '../models/Listing.js';
import { analyticsCache } from '../utils/cache.js';

const calcMedian = (values) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
};

const MIN_COMPARABLE_SAMPLE = 3;

export const getListingPriceIntelligence = async (listing) => {
  if (!listing) return null;

  const matchScope = {
    _id: { $ne: listing._id },
    status: 'active',
    city: listing.city,
    type: listing.type,
    isDemo: Boolean(listing.isDemo),
  };

  let comps = await Listing.find({ ...matchScope, locality: listing.locality })
    .select('rent securityDeposit areaSqFt furnishing')
    .lean();

  let scopeLabel = `${listing.type} in ${listing.locality}, ${listing.city}`;
  if (comps.length < MIN_COMPARABLE_SAMPLE) {
    comps = await Listing.find(matchScope)
      .select('rent securityDeposit areaSqFt furnishing')
      .lean();
    scopeLabel = `${listing.type} across ${listing.city}`;
  }

  if (comps.length < MIN_COMPARABLE_SAMPLE) {
    return {
      status: 'insufficient_data',
      label: 'Insufficient comparison data',
      sampleSize: comps.length,
      scope: scopeLabel,
      dataSource: listing.isDemo ? 'Demonstration listings' : 'Active marketplace listings',
      medianRent: null,
      avgRent: null,
      diffPercent: null,
    };
  }

  const rents = comps.map((c) => c.rent).filter((r) => Number.isFinite(r) && r > 0);
  const medianRent = calcMedian(rents);
  const avgRent = Math.round(rents.reduce((a, b) => a + b, 0) / rents.length);
  const diffPercent = medianRent > 0 ? Math.round(((listing.rent - medianRent) / medianRent) * 100) : 0;

  let status = 'near_median';
  let label = 'Near comparable listing median';
  if (diffPercent <= -8) {
    status = 'below_median';
    label = 'Below comparable listing median';
  } else if (diffPercent >= 8) {
    status = 'above_median';
    label = 'Above comparable listing median';
  }

  const validSqFt = comps.filter((c) => c.areaSqFt && c.areaSqFt >= 50);
  const avgRentPerSqFt =
    validSqFt.length >= MIN_COMPARABLE_SAMPLE
      ? Math.round(
          (validSqFt.reduce((sum, c) => sum + c.rent / c.areaSqFt, 0) / validSqFt.length) * 10
        ) / 10
      : null;

  return {
    status,
    label,
    sampleSize: rents.length,
    scope: scopeLabel,
    dataSource: listing.isDemo ? 'Demonstration dataset (not live market prices)' : 'Active asking rents',
    medianRent,
    avgRent,
    minRent: Math.min(...rents),
    maxRent: Math.max(...rents),
    diffPercent,
    avgRentPerSqFt,
    observationNote: 'Based on asking rents, not confirmed transaction prices.',
  };
};

export const getMarketAnalytics = async ({ includeDemo = false, city = null } = {}) => {
  const cacheKey = `market:${includeDemo ? 'demo' : 'live'}:${city || 'all'}`;
  const cached = analyticsCache.get(cacheKey);
  if (cached) return { ...cached, cached: true };

  const match = { status: 'active' };
  if (!includeDemo) match.isDemo = { $ne: true };
  if (city) match.city = city;

  const docs = await Listing.find(match)
    .select('city locality type rent securityDeposit areaSqFt furnishing createdAt isDemo sourceType priceHistory')
    .lean();

  if (docs.length === 0) {
    const empty = {
      isDemoMode: includeDemo,
      totalListings: 0,
      cityFilter: city || 'All Cities',
      summary: { medianRent: 0, avgRent: 0, avgDeposit: 0, avgRentPerSqFt: null },
      byCity: [],
      byType: [],
      byFurnishing: [],
      rentDistribution: [],
      topLocalities: [],
      note: includeDemo
        ? 'No active demonstration listings found. Run npm run seed:demo.'
        : 'No genuine live listings available yet. Toggle Demo Analytics Mode to explore the demonstration dataset.',
    };
    return empty;
  }

  const rents = docs.map((d) => d.rent);
  const deposits = docs.map((d) => d.securityDeposit || 0).filter((v) => v > 0);
  const sqFtDocs = docs.filter((d) => d.areaSqFt && d.areaSqFt >= 50);

  // Group by City
  const cityMap = new Map();
  for (const d of docs) {
    if (!cityMap.has(d.city)) cityMap.set(d.city, []);
    cityMap.get(d.city).push(d.rent);
  }
  const byCity = [...cityMap.entries()]
    .map(([name, arr]) => ({
      city: name,
      count: arr.length,
      medianRent: calcMedian(arr),
      avgRent: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
      minRent: Math.min(...arr),
      maxRent: Math.max(...arr),
    }))
    .sort((a, b) => b.count - a.count);

  // Group by Property Type
  const typeMap = new Map();
  for (const d of docs) {
    if (!typeMap.has(d.type)) typeMap.set(d.type, []);
    typeMap.get(d.type).push(d.rent);
  }
  const byType = [...typeMap.entries()]
    .map(([type, arr]) => ({
      type,
      count: arr.length,
      medianRent: calcMedian(arr),
      avgRent: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
    }))
    .sort((a, b) => a.medianRent - b.medianRent);

  // Group by Furnishing
  const furnMap = new Map();
  for (const d of docs) {
    const f = d.furnishing || 'semi-furnished';
    if (!furnMap.has(f)) furnMap.set(f, []);
    furnMap.get(f).push(d.rent);
  }
  const byFurnishing = [...furnMap.entries()].map(([furnishing, arr]) => ({
    furnishing,
    count: arr.length,
    medianRent: calcMedian(arr),
    avgRent: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
  }));

  // Price distribution buckets
  const buckets = [
    { label: '< ₹6k', min: 0, max: 5999, count: 0 },
    { label: '₹6k–10k', min: 6000, max: 9999, count: 0 },
    { label: '₹10k–15k', min: 10000, max: 14999, count: 0 },
    { label: '₹15k–25k', min: 15000, max: 24999, count: 0 },
    { label: '₹25k–40k', min: 25000, max: 39999, count: 0 },
    { label: '₹40k+', min: 40000, max: Infinity, count: 0 },
  ];
  for (const r of rents) {
    const bucket = buckets.find((b) => r >= b.min && r <= b.max);
    if (bucket) bucket.count += 1;
  }

  // Top localities
  const locMap = new Map();
  for (const d of docs) {
    const key = `${d.locality}|${d.city}`;
    if (!locMap.has(key)) locMap.set(key, { locality: d.locality, city: d.city, rents: [] });
    locMap.get(key).rents.push(d.rent);
  }
  const topLocalities = [...locMap.values()]
    .filter((l) => l.rents.length >= 2)
    .map((l) => ({
      locality: l.locality,
      city: l.city,
      count: l.rents.length,
      medianRent: calcMedian(l.rents),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const result = {
    isDemoMode: includeDemo,
    totalListings: docs.length,
    cityFilter: city || 'All Cities',
    summary: {
      medianRent: calcMedian(rents),
      avgRent: Math.round(rents.reduce((a, b) => a + b, 0) / rents.length),
      avgDeposit: deposits.length
        ? Math.round(deposits.reduce((a, b) => a + b, 0) / deposits.length)
        : 0,
      avgRentPerSqFt: sqFtDocs.length
        ? Math.round((sqFtDocs.reduce((s, d) => s + d.rent / d.areaSqFt, 0) / sqFtDocs.length) * 10) / 10
        : null,
    },
    byCity,
    byType,
    byFurnishing,
    rentDistribution: buckets.map(({ label, count }) => ({ label, count })),
    topLocalities,
    generatedAt: new Date().toISOString(),
    note: includeDemo
      ? 'Derived from clearly labelled demonstration listings (asking rents, not confirmed transaction prices).'
      : 'Derived strictly from active non-demonstration asking rents.',
  };

  analyticsCache.set(cacheKey, result);
  return { ...result, cached: false };
};
