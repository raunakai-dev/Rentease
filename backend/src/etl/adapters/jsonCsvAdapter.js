/**
 * Safe CSV & JSON parser adapters for authorized partner property feeds.
 * No third-party scraping or unauthorized extraction is performed.
 */
export const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

export const parseCsvRecords = (csvText = '', sourceName = 'Partner CSV Import') => {
  const lines = String(csvText)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const obj = { sourceType: 'external', sourceName, isDemo: false };
    headers.forEach((h, idx) => {
      if (values[idx] !== undefined && values[idx] !== '') {
        obj[h] = values[idx];
      }
    });
    return obj;
  });
};

export const parseJsonRecords = (payload, sourceName = 'Partner JSON Import') => {
  const arr = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.listings)
      ? payload.listings
      : [];

  return arr.map((item) => ({
    ...item,
    sourceType: item.isDemo ? 'demo' : 'external',
    sourceName: item.sourceName || sourceName,
    isDemo: Boolean(item.isDemo),
  }));
};
