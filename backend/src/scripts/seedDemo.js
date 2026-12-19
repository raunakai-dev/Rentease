import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { generateDemoListings } from '../etl/adapters/demoAdapter.js';
import { runIngestionPipeline } from '../etl/pipeline.js';

dotenv.config();

const count = Number(process.env.DEMO_SEED_COUNT || 200);

async function seedDemo() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to MongoDB. Generating ${count} idempotent demonstration listings...`);

  const rawRecords = generateDemoListings(count);
  const log = await runIngestionPipeline({
    sourceName: 'RentEase Demo Dataset',
    adapterType: 'demo',
    rawRecords,
    trigger: 'cli',
  });

  console.log('Demo seed complete:', {
    status: log.status,
    fetched: log.fetched,
    created: log.created,
    updated: log.updated,
    duplicates: log.duplicates,
    failed: log.failed,
    durationMs: log.durationMs,
  });

  await mongoose.disconnect();
}

seedDemo().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
