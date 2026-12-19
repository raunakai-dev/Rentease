/**
 * Bounded in-memory TTL cache for single-instance free-tier deployments.
 * Prevents unbounded memory growth while caching expensive analytics & AI search parses.
 */
export class TTLCache {
  constructor({ maxEntries = 250, defaultTtlMs = 5 * 60 * 1000 } = {}) {
    this.maxEntries = maxEntries;
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  delete(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

export const analyticsCache = new TTLCache({ maxEntries: 100, defaultTtlMs: 5 * 60 * 1000 });
export const aiSearchCache = new TTLCache({ maxEntries: 200, defaultTtlMs: 30 * 60 * 1000 });
export const poiCache = new TTLCache({ maxEntries: 150, defaultTtlMs: 6 * 60 * 60 * 1000 });
