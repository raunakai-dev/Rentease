import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSafeListingFilterFromParsed,
  deterministicParseQuery,
} from '../src/services/aiSearchService.js';
import { scoreListingForProfile } from '../src/services/recommendationService.js';
import {
  computeListingFingerprint,
  normalizeAmenities,
  normalizeListingRecord,
  parseCurrencyNumber,
} from '../src/etl/normalizer.js';
import { generateDemoListings } from '../src/etl/adapters/demoAdapter.js';
import { parseCsvRecords, parseJsonRecords } from '../src/etl/adapters/jsonCsvAdapter.js';
import { haversineKm, isSafeHttpUrl, isValidObjectId, stripHtml } from '../src/utils/sanitize.js';

test('deterministic AI search parses natural-language Indian rental queries', () => {
  const parsed = deterministicParseQuery(
    'Find me a furnished PG under 8000 near SRM University with WiFi and AC for girls'
  );
  assert.equal(parsed.type, 'PG');
  assert.equal(parsed.furnishing, 'furnished');
  assert.equal(parsed.maxRent, 8000);
  assert.equal(parsed.city, 'Amaravati');
  assert.equal(parsed.genderPreference, 'Female');
  assert.ok(parsed.requiredAmenities.includes('WiFi'));
  assert.ok(parsed.requiredAmenities.includes('AC'));
});

test('deterministic AI search parses k-suffix budgets and radius', () => {
  const parsed = deterministicParseQuery('2BHK in Bengaluru under 25k within 3 km with parking');
  assert.equal(parsed.type, '2BHK');
  assert.equal(parsed.city, 'Bengaluru');
  assert.equal(parsed.maxRent, 25000);
  assert.equal(parsed.radiusKm, 3);
  assert.ok(parsed.requiredAmenities.includes('Parking'));
});

test('buildSafeListingFilterFromParsed emits only safe whitelisted fields', () => {
  const filter = buildSafeListingFilterFromParsed({
    city: 'Lucknow',
    maxRent: 18000,
    type: '2BHK',
    requiredAmenities: ['Parking'],
    $where: 'evil()',
  });
  assert.equal(filter.status, 'active');
  assert.equal(filter.type, '2BHK');
  assert.deepEqual(filter.rent, { $lte: 18000 });
  assert.equal(filter.$where, undefined);
});

test('recommendation scoring produces transparent score and human-readable reasons', () => {
  const profile = {
    budgetMin: 5000,
    budgetMax: 15000,
    cities: new Set(['bengaluru']),
    localities: new Set(['koramangala']),
    types: new Set(['pg']),
    amenities: new Set(['wifi', 'ac']),
    furnishing: 'furnished',
  };
  const listing = {
    rent: 11000,
    city: 'Bengaluru',
    locality: 'Koramangala',
    type: 'PG',
    amenities: ['WiFi', 'AC', 'Meals'],
    furnishing: 'furnished',
    updatedAt: new Date(),
  };
  const result = scoreListingForProfile(listing, profile);
  assert.ok(result.score >= 90, `Expected high score, got ${result.score}`);
  assert.ok(result.reasons.some((r) => r.includes('budget')));
  assert.ok(result.reasons.some((r) => r.includes('Koramangala')));
});

test('ETL normalizer handles currency, amenities, XSS stripping, and valid GeoJSON', () => {
  assert.equal(parseCurrencyNumber('₹12,500/mo'), 12500);
  assert.deepEqual(normalizeAmenities('wi-fi | Air Conditioning | Mess').sort(), ['AC', 'Meals', 'WiFi']);

  const res = normalizeListingRecord({
    title: '<b>Nice PG</b> in Madhapur',
    description: '<script>alert(1)</script>Spacious room near metro and offices.',
    rent: '₹9,500',
    city: 'hyd',
    locality: 'Madhapur',
    type: 'pg',
    lat: 17.4483,
    lng: 78.3915,
    images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267'],
    sourceType: 'external',
    sourceName: 'TestFeed',
    externalId: 'EXT-101',
  });
  assert.equal(res.ok, true);
  assert.equal(res.record.city, 'Hyderabad');
  assert.equal(res.record.rent, 9500);
  assert.ok(!res.record.title.includes('<b>'));
  assert.ok(!res.record.description.includes('<script>'));
  assert.deepEqual(res.record.location, { type: 'Point', coordinates: [78.3915, 17.4483] });
});

test('ETL fingerprint is deterministic for deduplication', () => {
  const fp1 = computeListingFingerprint({
    sourceName: 'FeedA',
    externalId: 'ABC-1',
    city: 'Pune',
    locality: 'Baner',
    type: '1BHK',
    rent: 15000,
    title: 'Sunny 1BHK',
  });
  const fp2 = computeListingFingerprint({
    sourceName: 'feeda',
    externalId: 'abc-1',
    city: 'Pune',
    locality: 'Baner',
    type: '1BHK',
    rent: 16000,
    title: 'Sunny 1BHK Updated',
  });
  assert.equal(fp1, fp2);
});

test('demo adapter generates 720 geographically valid Indian demo listings across 28 cities', () => {
  const records = generateDemoListings(720);
  assert.equal(records.length, 720);
  assert.ok(records.every((r) => r.isDemo === true && r.sourceType === 'demo'));
  assert.ok(records.every((r) => r.lat >= 6 && r.lat <= 37 && r.lng >= 68 && r.lng <= 98));
  const cities = new Set(records.map((r) => r.city));
  assert.equal(cities.size, 28);
});

test('CSV and JSON adapters parse partner feeds safely', () => {
  const csv = 'title,rent,city,locality,type\n"Cozy Studio",12000,Pune,Baner,Studio';
  const csvParsed = parseCsvRecords(csv, 'PartnerCSV');
  assert.equal(csvParsed.length, 1);
  assert.equal(csvParsed[0].title, 'Cozy Studio');
  assert.equal(csvParsed[0].sourceName, 'PartnerCSV');

  const jsonParsed = parseJsonRecords({ listings: [{ title: 'Flat A', rent: 20000, city: 'Mumbai', locality: 'Powai' }] });
  assert.equal(jsonParsed.length, 1);
  assert.equal(jsonParsed[0].sourceType, 'external');
});

test('security & geospatial helpers validate URLs, IDs, HTML, and distance', () => {
  assert.equal(isSafeHttpUrl('https://example.com/a.jpg'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('not-an-id'), false);
  assert.ok(!stripHtml('<img onerror=alert(1) src=x>Hello').includes('onerror'));
  const km = haversineKm(12.9352, 77.6245, 12.9784, 77.6408); // Koramangala to Indiranagar
  assert.ok(km > 4 && km < 7, `Expected ~5km, got ${km}`);
});
