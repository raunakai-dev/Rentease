import crypto from 'crypto';
import { z } from 'zod';
import {
  AMENITIES,
  CITY_GEO,
  getCityFallbackCoords,
  normalizeCityAlias,
  PROPERTY_TYPES,
} from '../utils/constants.js';
import { isSafeHttpUrl, stripHtml } from '../utils/sanitize.js';

const RawListingSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(4000).optional().default(''),
  rent: z.union([z.number(), z.string()]),
  securityDeposit: z.union([z.number(), z.string()]).optional().default(0),
  maintenanceCharges: z.union([z.number(), z.string()]).optional().default(0),
  city: z.string().min(2),
  locality: z.string().min(2),
  address: z.string().optional().default(''),
  lat: z.union([z.number(), z.string()]).optional(),
  lng: z.union([z.number(), z.string()]).optional(),
  type: z.string().optional().default('PG'),
  bedrooms: z.union([z.number(), z.string()]).optional().default(1),
  bathrooms: z.union([z.number(), z.string()]).optional().default(1),
  areaSqFt: z.union([z.number(), z.string()]).optional().nullable(),
  furnishing: z.string().optional().default('semi-furnished'),
  occupancy: z.string().optional().default('any'),
  genderPreference: z.string().optional().default('Any'),
  amenities: z.union([z.array(z.string()), z.string()]).optional().default([]),
  images: z.union([z.array(z.string()), z.string()]).optional().default([]),
  availableFrom: z.union([z.string(), z.date()]).optional(),
  sourceType: z.enum(['native', 'external', 'demo']).optional().default('external'),
  sourceName: z.string().optional().default('Authorized Partner Feed'),
  sourceUrl: z.string().optional().nullable(),
  externalId: z.string().optional().nullable(),
  isDemo: z.boolean().optional().default(false),
});

export const parseCurrencyNumber = (value, fallback = 0) => {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : fallback;
  const cleaned = String(value || '').replace(/[₹,\sINRinr/mo]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
};

export const normalizePropertyType = (raw = 'PG') => {
  const s = String(raw).trim().toLowerCase();
  const found = PROPERTY_TYPES.find((t) => t.toLowerCase() === s);
  if (found) return found;
  if (s.includes('3') && s.includes('bhk')) return '3BHK';
  if (s.includes('2') && s.includes('bhk')) return '2BHK';
  if (s.includes('1') && s.includes('bhk')) return '1BHK';
  if (s.includes('studio')) return 'Studio';
  if (s.includes('shared')) return 'Shared Room';
  if (s.includes('private') || s.includes('single room')) return 'Private Room';
  if (s.includes('apartment')) return 'Apartment';
  if (s.includes('flat')) return 'Flat';
  return 'PG';
};

export const normalizeFurnishing = (raw = 'semi-furnished') => {
  const s = String(raw).trim().toLowerCase();
  if (s.includes('un')) return 'unfurnished';
  if (s.includes('semi')) return 'semi-furnished';
  if (s.includes('full') || s === 'furnished') return 'furnished';
  return 'semi-furnished';
};

export const normalizeAmenities = (raw) => {
  const list = Array.isArray(raw)
    ? raw
    : String(raw || '')
        .split(/[|,;]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const normalized = new Set();
  for (const item of list) {
    const low = item.toLowerCase();
    const match = AMENITIES.find((a) => a.toLowerCase() === low);
    if (match) normalized.add(match);
    else if (low.includes('wifi') || low.includes('wi-fi') || low.includes('internet')) normalized.add('WiFi');
    else if (low === 'ac' || low.includes('air cond')) normalized.add('AC');
    else if (low.includes('meal') || low.includes('food') || low.includes('mess') || low.includes('tiffin')) normalized.add('Meals');
    else if (low.includes('park')) normalized.add('Parking');
    else if (low.includes('laund')) normalized.add('Laundry');
    else if (low.includes('gym') || low.includes('fitness')) normalized.add('Gym');
    else if (low.includes('power') || low.includes('backup')) normalized.add('Power Backup');
    else if (low.includes('secur') || low.includes('cctv')) normalized.add('Security');
    else if (low.includes('lift') || low.includes('elev')) normalized.add('Lift');
    else if (low.includes('balcon')) normalized.add('Balcony');
    else if (low.includes('purif') || low === 'ro') normalized.add('Water Purifier');
    else if (low.includes('geyser') || low.includes('hot water')) normalized.add('Geyser');
    else if (low.includes('desk') || low.includes('study')) normalized.add('Study Desk');
    else if (low.includes('fridge') || low.includes('refrig')) normalized.add('Refrigerator');
    else if (low.includes('wash')) normalized.add('Washing Machine');
    else if (low.includes('housekeep') || low.includes('clean')) normalized.add('Housekeeping');
  }
  return [...normalized];
};

export const computeListingFingerprint = ({ sourceName, externalId, city, locality, type, rent, title }) => {
  const seed = externalId
    ? `${String(sourceName).toLowerCase()}::${String(externalId).toLowerCase()}`
    : [
        String(city).toLowerCase().trim(),
        String(locality).toLowerCase().trim(),
        String(type).toLowerCase().trim(),
        String(title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40),
        Math.round(Number(rent || 0) / 500) * 500,
      ].join('::');

  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, 32);
};

export const normalizeListingRecord = (raw) => {
  const parsed = RawListingSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    };
  }

  const d = parsed.data;
  const rent = parseCurrencyNumber(d.rent, 0);
  if (rent < 500 || rent > 1000000) {
    return { ok: false, error: `Invalid rent amount: ${d.rent}` };
  }

  const city = normalizeCityAlias(stripHtml(d.city));
  const locality = stripHtml(d.locality);
  const title = stripHtml(d.title);
  const description = stripHtml(d.description);
  const type = normalizePropertyType(d.type);

  // Coordinate validation with safe city centroid fallback
  let lat = Number(d.lat);
  let lng = Number(d.lng);
  const hasValidCoords =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 6 &&
    lat <= 37 &&
    lng >= 68 &&
    lng <= 98;

  if (!hasValidCoords) {
    const cityInfo = CITY_GEO[city];
    const locMatch = cityInfo?.localities?.find(
      (l) => l.name.toLowerCase() === locality.toLowerCase()
    );
    const fallback = locMatch || getCityFallbackCoords(city);
    lat = fallback.lat;
    lng = fallback.lng;
  }

  const images = (Array.isArray(d.images) ? d.images : String(d.images || '').split(/[|,]/))
    .map((u) => u.trim())
    .filter(isSafeHttpUrl)
    .slice(0, 6);

  const areaSqFt = d.areaSqFt ? parseCurrencyNumber(d.areaSqFt, null) : null;
  const dataQualityStatus =
    images.length > 0 && hasValidCoords && description.length >= 20
      ? 'complete'
      : images.length > 0
        ? 'partial'
        : 'needs_review';

  const sourceType = d.isDemo ? 'demo' : d.sourceType;
  const sourceName = stripHtml(d.sourceName || (d.isDemo ? 'RentEase Demo Dataset' : 'External Feed'));
  const sourceUrl = d.sourceUrl && isSafeHttpUrl(d.sourceUrl) ? d.sourceUrl : null;
  const externalId = d.externalId ? stripHtml(d.externalId) : null;

  const fingerprint = computeListingFingerprint({
    sourceName,
    externalId,
    city,
    locality,
    type,
    rent,
    title,
  });

  const genderRaw = String(d.genderPreference || 'Any').toLowerCase();
  const genderPreference =
    genderRaw === 'male' || genderRaw === 'boys'
      ? 'Male'
      : genderRaw === 'female' || genderRaw === 'girls'
        ? 'Female'
        : 'Any';

  const occRaw = String(d.occupancy || 'any').toLowerCase();
  const occupancy = ['single', 'double', 'triple', 'family', 'any'].includes(occRaw)
    ? occRaw
    : 'any';

  return {
    ok: true,
    record: {
      title,
      description,
      rent,
      securityDeposit: parseCurrencyNumber(d.securityDeposit, Math.round(rent * 2)),
      maintenanceCharges: parseCurrencyNumber(d.maintenanceCharges, 0),
      city,
      locality,
      address: stripHtml(d.address || `${locality}, ${city}`),
      location: { type: 'Point', coordinates: [lng, lat] },
      type,
      bedrooms: Math.max(0, Math.min(10, Number(d.bedrooms) || 1)),
      bathrooms: Math.max(0, Math.min(10, Number(d.bathrooms) || 1)),
      areaSqFt: areaSqFt && areaSqFt >= 50 ? areaSqFt : null,
      furnishing: normalizeFurnishing(d.furnishing),
      occupancy,
      genderPreference,
      amenities: normalizeAmenities(d.amenities),
      images,
      availableFrom: d.availableFrom ? new Date(d.availableFrom) : new Date(),
      status: 'active',
      verificationStatus: 'unverified',
      sourceType,
      sourceName,
      sourceUrl,
      externalId,
      fingerprint,
      lastFetchedAt: new Date(),
      dataQualityStatus,
      isDemo: sourceType === 'demo',
    },
  };
};
