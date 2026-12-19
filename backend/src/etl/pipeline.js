import Listing from '../models/Listing.js';
import IngestionLog from '../models/IngestionLog.js';
import { normalizeListingRecord } from './normalizer.js';
import { notifyPriceDrop } from '../services/notificationService.js';
import { analyticsCache } from '../utils/cache.js';

/**
 * Runs the modular ETL pipeline for any source adapter.
 * Deduplicates via SHA-256 fingerprint, tracks price history, marks stale records,
 * and persists a detailed IngestionLog entry.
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

  for (const raw of rawRecords) {
    try {
      const normalized = normalizeListingRecord(raw);
      if (!normalized.ok) {
        stats.failed += 1;
        if (stats.errorMessages.length < 25) {
          stats.errorMessages.push(normalized.error);
        }
        continue;
      }

      const rec = normalized.record;
      if (seenFingerprints.has(rec.fingerprint)) {
        stats.duplicates += 1;
        continue;
      }
      seenFingerprints.add(rec.fingerprint);

      const existing = await Listing.findOne({ fingerprint: rec.fingerprint });
      if (!existing) {
        await Listing.create({
          ...rec,
          priceHistory: [{ rent: rec.rent, recordedAt: new Date() }],
        });
        stats.created += 1;
      } else {
        const oldRent = existing.rent;
        const rentChanged = oldRent !== rec.rent;

        existing.title = rec.title;
        existing.description = rec.description || existing.description;
        existing.rent = rec.rent;
        existing.securityDeposit = rec.securityDeposit;
        existing.maintenanceCharges = rec.maintenanceCharges;
        existing.amenities = rec.amenities.length ? rec.amenities : existing.amenities;
        existing.images = rec.images.length ? rec.images : existing.images;
        existing.furnishing = rec.furnishing;
        existing.location = rec.location;
        existing.lastFetchedAt = new Date();
        existing.dataQualityStatus = rec.dataQualityStatus;
        if (existing.status === 'stale') existing.status = 'active';

        if (rentChanged) {
          existing.priceHistory.push({ rent: rec.rent, recordedAt: new Date() });
          await existing.save();
          if (rec.rent < oldRent) {
            await notifyPriceDrop(existing, oldRent, rec.rent);
          }
          stats.updated += 1;
        } else {
          await existing.save();
          stats.duplicates += 1;
        }
      }
    } catch (err) {
      stats.failed += 1;
      if (stats.errorMessages.length < 25) {
        stats.errorMessages.push(err.message);
      }
    }
  }

  // Mark stale records from the same non-native source not seen recently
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

  const durationMs = Date.now() - startedAt;
  const status =
    stats.failed === stats.fetched && stats.fetched > 0
      ? 'failed'
      : stats.failed > 0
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
