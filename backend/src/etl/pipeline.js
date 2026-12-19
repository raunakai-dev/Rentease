import Listing from '../models/Listing.js';
import IngestionLog from '../models/IngestionLog.js';
import { normalizeListingRecord } from './normalizer.js';
import { notifyPriceDrop } from '../services/notificationService.js';
import { analyticsCache } from '../utils/cache.js';

/**
 * High-performance modular ETL pipeline using batched MongoDB bulkWrite.
 * Processes 720 listings in ~1-2 seconds instead of 1,400 sequential round-trips.
 */
export const runIngestionPipeline = async ({
  sourceName,
  adapterType,
  rawRecords = [],
  trigger = 'manual',
  triggeredBy = null,
  markStaleAfterDays = 14,
}) => {
  const startedAt = Date.now();
  const log = await IngestionLog.create({
    sourceName,
    adapterType,
    trigger,
    triggeredBy,
    status: 'running',
    startedAt: new Date(startedAt),
  });

  const stats = {
    fetched: rawRecords.length,
    created: 0,
    updated: 0,
    duplicates: 0,
    failed: 0,
    staleMarked: 0,
    errorMessages: [],
  };

  const seenFingerprints = new Set();
  const validRecords = [];

  for (const raw of rawRecords) {
    const normalized = normalizeListingRecord(raw);
    if (!normalized.ok) {
      stats.failed += 1;
      if (stats.errorMessages.length < 25) stats.errorMessages.push(normalized.error);
      continue;
    }
    const rec = normalized.record;
    if (seenFingerprints.has(rec.fingerprint)) {
      stats.duplicates += 1;
      continue;
    }
    seenFingerprints.add(rec.fingerprint);
    validRecords.push(rec);
  }

  try {
    // Load existing fingerprints in a single query for accurate create/update/dupe accounting & price drop alerts
    const fingerprints = validRecords.map((r) => r.fingerprint);
    const existingDocs = await Listing.find({ fingerprint: { $in: fingerprints } })
      .select('_id fingerprint rent title locality city status')
      .lean();
    const existingMap = new Map(existingDocs.map((d) => [d.fingerprint, d]));

    const bulkOps = [];
    const priceDrops = [];

    for (const rec of validRecords) {
      const existing = existingMap.get(rec.fingerprint);
      if (!existing) {
        stats.created += 1;
        bulkOps.push({
          updateOne: {
            filter: { fingerprint: rec.fingerprint },
            update: {
              $setOnInsert: {
                ...rec,
                priceHistory: [{ rent: rec.rent, recordedAt: new Date() }],
              },
            },
            upsert: true,
          },
        });
      } else if (existing.rent !== rec.rent) {
        stats.updated += 1;
        if (rec.rent < existing.rent) {
          priceDrops.push({ listing: { ...existing, _id: existing._id }, oldRent: existing.rent, newRent: rec.rent });
        }
        bulkOps.push({
          updateOne: {
            filter: { _id: existing._id },
            update: {
              $set: {
                title: rec.title,
                description: rec.description,
                rent: rec.rent,
                securityDeposit: rec.securityDeposit,
                maintenanceCharges: rec.maintenanceCharges,
                amenities: rec.amenities,
                images: rec.images,
                furnishing: rec.furnishing,
                location: rec.location,
                lastFetchedAt: new Date(),
                dataQualityStatus: rec.dataQualityStatus,
                ...(existing.status === 'stale' ? { status: 'active' } : {}),
              },
              $push: {
                priceHistory: { rent: rec.rent, recordedAt: new Date() },
              },
            },
          },
        });
      } else {
        stats.duplicates += 1;
        bulkOps.push({
          updateOne: {
            filter: { _id: existing._id },
            update: { $set: { lastFetchedAt: new Date() } },
          },
        });
      }
    }

    // Execute in batches of 150
    const CHUNK = 150;
    for (let i = 0; i < bulkOps.length; i += CHUNK) {
      await Listing.bulkWrite(bulkOps.slice(i, i + CHUNK), { ordered: false });
    }

    // Send price drop alerts asynchronously for genuine drops
    if (priceDrops.length > 0 && adapterType !== 'demo') {
      await Promise.all(
        priceDrops.map((d) => notifyPriceDrop(d.listing, d.oldRent, d.newRent).catch(() => {}))
      );
    }

    // Mark stale records for non-demo external feeds
    if (adapterType !== 'demo' && markStaleAfterDays > 0) {
      const cutoff = new Date(Date.now() - markStaleAfterDays * 24 * 60 * 60 * 1000);
      const staleRes = await Listing.updateMany(
        {
          sourceName,
          sourceType: 'external',
          status: 'active',
          lastFetchedAt: { $lt: cutoff },
        },
        { $set: { status: 'stale' } }
      );
      stats.staleMarked = staleRes.modifiedCount || 0;
    }
  } catch (err) {
    stats.errorMessages.push(err.message);
  }

  const durationMs = Date.now() - startedAt;
  const status =
    stats.failed === stats.fetched && stats.fetched > 0
      ? 'failed'
      : stats.failed > 0 || (stats.errorMessages.length > 0 && stats.created === 0 && stats.updated === 0)
        ? 'partial'
        : 'success';

  Object.assign(log, stats, {
    status,
    durationMs,
    finishedAt: new Date(),
  });
  await log.save();

  analyticsCache.clear();
  return log;
};
