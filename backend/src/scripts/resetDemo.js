import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import SavedListing from '../models/SavedListing.js';
import RecentlyViewed from '../models/RecentlyViewed.js';

dotenv.config();

/**
 * Safely deletes ONLY demonstration listings (isDemo: true).
 * Genuine native user-created listings are never touched.
 */
async function resetDemo() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }
  await mongoose.connect(process.env.MONGODB_URI);

  const demoListings = await Listing.find({ isDemo: true }).select('_id');
  const demoIds = demoListings.map((l) => l._id);

  if (demoIds.length === 0) {
    console.log('No demonstration listings found.');
    await mongoose.disconnect();
    return;
  }

  await SavedListing.deleteMany({ listingId: { $in: demoIds } });
  await RecentlyViewed.deleteMany({ listingId: { $in: demoIds } });
  const result = await Listing.deleteMany({ _id: { $in: demoIds }, isDemo: true });

  console.log(`Removed ${result.deletedCount} demonstration listings. Native user data untouched.`);
  await mongoose.disconnect();
}

resetDemo().catch((err) => {
  console.error('Reset demo failed:', err.message);
  process.exit(1);
});
