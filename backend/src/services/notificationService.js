import Notification from '../models/Notification.js';
import SavedListing from '../models/SavedListing.js';
import SavedSearch from '../models/SavedSearch.js';

let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const createNotification = async ({
  userId,
  type,
  title,
  body,
  link = '/dashboard',
  metadata = {},
  dedupeKey = null,
}) => {
  try {
    if (!userId) return null;

    if (dedupeKey) {
      const existing = await Notification.findOne({ userId, dedupeKey });
      if (existing) return existing;
    }

    const notification = await Notification.create({
      userId,
      type,
      title,
      body,
      link,
      metadata,
      dedupeKey,
    });

    if (ioInstance) {
      ioInstance.to(`user:${userId.toString()}`).emit('notification:new', notification);
    }

    return notification;
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
};

export const notifyPriceDrop = async (listing, oldRent, newRent) => {
  if (!listing || newRent >= oldRent) return;

  const saved = await SavedListing.find({ listingId: listing._id }).select('userId');
  const dropPercent = Math.round(((oldRent - newRent) / oldRent) * 100);
  const dateKey = new Date().toISOString().slice(0, 10);

  await Promise.all(
    saved.map((item) =>
      createNotification({
        userId: item.userId,
        type: 'price_drop',
        title: `Price dropped ${dropPercent}% on ${listing.title}`,
        body: `Rent decreased from ₹${oldRent.toLocaleString('en-IN')} to ₹${newRent.toLocaleString('en-IN')}/month in ${listing.locality}, ${listing.city}.`,
        link: `/listings/${listing._id}`,
        metadata: { listingId: listing._id, oldRent, newRent, dropPercent },
        dedupeKey: `price-drop:${listing._id}:${newRent}:${dateKey}`,
      })
    )
  );
};

export const notifyAvailabilityChange = async (listing, newStatus) => {
  if (!listing) return;
  const saved = await SavedListing.find({ listingId: listing._id }).select('userId');
  const dateKey = new Date().toISOString().slice(0, 10);

  await Promise.all(
    saved.map((item) =>
      createNotification({
        userId: item.userId,
        type: 'availability_change',
        title: `Availability updated: ${listing.title}`,
        body: `This saved property in ${listing.locality} is now marked as ${newStatus}.`,
        link: `/listings/${listing._id}`,
        metadata: { listingId: listing._id, status: newStatus },
        dedupeKey: `avail:${listing._id}:${newStatus}:${dateKey}`,
      })
    )
  );
};

export const notifySavedSearchMatches = async (listing) => {
  if (!listing || listing.isDemo || listing.status !== 'active') return;
  const searches = await SavedSearch.find({ priceAlertEnabled: true }).limit(200);

  for (const s of searches) {
    if (s.userId.toString() === listing.landlordId?.toString()) continue;
    const f = s.filters || {};
    if (f.city && f.city.toLowerCase() !== listing.city.toLowerCase()) continue;
    if (f.type && f.type.toLowerCase() !== listing.type.toLowerCase()) continue;
    if (f.maxRent && listing.rent > Number(f.maxRent)) continue;
    if (f.minRent && listing.rent < Number(f.minRent)) continue;

    await createNotification({
      userId: s.userId,
      type: 'saved_search_match',
      title: `New match for "${s.name}"`,
      body: `${listing.title} in ${listing.locality}, ${listing.city} at ₹${listing.rent.toLocaleString('en-IN')}/mo.`,
      link: `/listings/${listing._id}`,
      metadata: { listingId: listing._id, savedSearchId: s._id },
      dedupeKey: `search-match:${s._id}:${listing._id}`,
    });
  }
};
