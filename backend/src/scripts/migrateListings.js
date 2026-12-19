import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import { CITY_GEO, getCityFallbackCoords, normalizeCityAlias } from '../utils/constants.js';

dotenv.config();

/**
 * Backward-compatible migration:
 * Populates new v2 schema fields on existing native listings without deleting or overwriting user data.
 */
async function migrate() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for migration');

  const listings = await Listing.find({});
  let updated = 0;

  for (const listing of listings) {
    let changed = false;

    if (!listing.sourceType) {
      listing.sourceType = 'native';
      changed = true;
    }
    if (!listing.sourceName) {
      listing.sourceName = 'RentEase Direct';
      changed = true;
    }
    if (!listing.status) {
      listing.status = 'active';
      changed = true;
    }
    if (!listing.furnishing) {
      listing.furnishing = 'semi-furnished';
      changed = true;
    }
    if (!listing.occupancy) {
      listing.occupancy = 'any';
      changed = true;
    }
    if (listing.securityDeposit === undefined) {
      listing.securityDeposit = listing.rent * 2;
      changed = true;
    }
    if (listing.maintenanceCharges === undefined) {
      listing.maintenanceCharges = 0;
      changed = true;
    }
    if (!listing.location?.coordinates || listing.location.coordinates.length !== 2) {
      const normalizedCity = normalizeCityAlias(listing.city);
      const cityInfo = CITY_GEO[normalizedCity];
      const loc = cityInfo?.localities?.find(
        (l) => l.name.toLowerCase() === String(listing.locality || '').toLowerCase()
      );
      const coords = loc || getCityFallbackCoords(normalizedCity);
      listing.location = { type: 'Point', coordinates: [coords.lng, coords.lat] };
      changed = true;
    }
    if (!listing.priceHistory || listing.priceHistory.length === 0) {
      listing.priceHistory = [{ rent: listing.rent, recordedAt: listing.createdAt || new Date() }];
      changed = true;
    }
    if (listing.isDemo === undefined) {
      listing.isDemo = false;
      changed = true;
    }

    if (changed) {
      await listing.save();
      updated += 1;
    }
  }

  console.log(`Migration complete. Inspected ${listings.length} listings, updated ${updated}.`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
