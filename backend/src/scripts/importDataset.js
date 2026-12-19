import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { parseCsvRecords, parseJsonRecords } from '../etl/adapters/jsonCsvAdapter.js';
import { generateDemoListings } from '../etl/adapters/demoAdapter.js';
import { normalizeListingRecord } from '../etl/normalizer.js';
import { runIngestionPipeline } from '../etl/pipeline.js';

dotenv.config();

/**
 * Generates an honest import quality & attribution report (JSON + Markdown).
 */
export const buildImportReport = (rawRecords, sourceSummary) => {
  const byCity = {};
  const missingFields = {
    description: 0,
    securityDeposit: 0,
    areaSqFt: 0,
    images: 0,
    sourceUrl: 0,
  };
  const seen = new Set();
  let duplicates = 0;
  let invalid = 0;
  let withImages = 0;

  for (const raw of rawRecords) {
    const norm = normalizeListingRecord(raw);
    if (!norm.ok) {
      invalid += 1;
      continue;
    }
    const r = norm.record;
    if (seen.has(r.fingerprint)) {
      duplicates += 1;
      continue;
    }
    seen.add(r.fingerprint);

    byCity[r.city] = (byCity[r.city] || 0) + 1;
    if (!r.description) missingFields.description += 1;
    if (!r.securityDeposit) missingFields.securityDeposit += 1;
    if (!r.areaSqFt) missingFields.areaSqFt += 1;
    if (!r.images || r.images.length === 0) missingFields.images += 1;
    else withImages += 1;
    if (!r.sourceUrl) missingFields.sourceUrl += 1;
  }

  return {
    generatedAt: new Date().toISOString(),
    sourceSummary,
    totalInput: rawRecords.length,
    uniqueValid: seen.size,
    duplicates,
    invalid,
    withImages,
    cityCount: Object.keys(byCity).length,
    byCity: Object.fromEntries(Object.entries(byCity).sort((a, b) => b[1] - a[1])),
    missingFields,
  };
};

async function main() {
  const args = process.argv.slice(2);
  const fileArg = args.find((a) => a.startsWith('--file='))?.split('=')[1];
  const sourceName = args.find((a) => a.startsWith('--source='))?.split('=')[1] || 'Authorized Dataset';
  const dryRun = args.includes('--dry-run');
  const useDemo = !fileArg;

  let rawRecords = [];
  let adapterType = 'demo';
  let resolvedSource = 'RentEase Curated Demo Dataset (28 Cities)';

  if (useDemo) {
    rawRecords = generateDemoListings(720);
  } else {
    const absPath = path.resolve(fileArg);
    const content = fs.readFileSync(absPath, 'utf8');
    if (absPath.toLowerCase().endsWith('.csv')) {
      rawRecords = parseCsvRecords(content, sourceName);
      adapterType = 'csv';
    } else {
      rawRecords = parseJsonRecords(JSON.parse(content), sourceName);
      adapterType = 'json';
    }
    resolvedSource = sourceName;
  }

  const report = buildImportReport(rawRecords, resolvedSource);
  fs.writeFileSync('import-report.json', JSON.stringify(report, null, 2));

  const mdLines = [
    '# RentEase Dataset Import Report',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Source:** ${report.sourceSummary}`,
    `- **Total Input Records:** ${report.totalInput}`,
    `- **Unique Valid Records:** ${report.uniqueValid}`,
    `- **Duplicates Skipped:** ${report.duplicates}`,
    `- **Invalid Records:** ${report.invalid}`,
    `- **Cities Covered:** ${report.cityCount}`,
    `- **Listings with Images:** ${report.withImages}`,
    '',
    '## Investigated External Sources',
    '- `apify.com/themineworks/housing-com-scraper` — Skipped (paid/credit-gated scraper; Housing.com ToS restricts automated scraping & image republication).',
    '- `apify.com/ahmed_jasarevic/nobroker-scraper` — Skipped (paid/credit-gated scraper; NoBroker ToS restricts automated scraping & image republication).',
    '- `insideairbnb.com/get-the-data/` — Skipped for monthly Indian rentals (CC BY 4.0 short-term data; currently covers zero Indian cities).',
    '',
    '## Missing Fields',
    ...Object.entries(report.missingFields).map(([k, v]) => `- \`${k}\`: ${v}`),
    '',
    '## City-Wise Listing Counts',
    '| City | Count |',
    '|---|---|',
    ...Object.entries(report.byCity).map(([city, c]) => `| ${city} | ${c} |`),
    '',
  ];
  fs.writeFileSync('IMPORT_REPORT.md', mdLines.join('\n'));
  console.log(`Generated IMPORT_REPORT.md (${report.uniqueValid} unique listings across ${report.cityCount} cities).`);

  if (dryRun) {
    console.log('Dry run complete — database was not modified.');
    return;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required when not using --dry-run.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const log = await runIngestionPipeline({
    sourceName: resolvedSource,
    adapterType,
    rawRecords,
    trigger: 'cli',
  });
  console.log('Ingestion complete:', {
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

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('importDataset.js')) {
  main().catch((err) => {
    console.error('Import failed:', err.message);
    process.exit(1);
  });
}
