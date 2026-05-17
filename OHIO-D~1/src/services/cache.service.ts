/**
 * Small LRU-ish cache with sessionStorage hydration.
 *
 * Used by `geo.service` to avoid refetching the same large GeoJSON files
 * within a single session, and by the census client to cache ACS payloads.
 *
 * Hydration is best-effort: if the payload is bigger than the storage quota,
 * we silently fall back to memory-only.
 */
type Entry<T> = { value: T; ts: number; bytes: number };

const STORAGE_PREFIX = 'odi:cache:';

export class Cache<T = unknown> {
  private map = new Map<string, Entry<T>>();

  constructor(
    private readonly maxEntries = 50,
    private readonly maxBytes = 6 * 1024 * 1024,
    private readonly hydrate = false,
  ) {}

  get(key: string): T | undefined {
    let e = this.map.get(key);
    if (!e && this.hydrate) {
      try {
        const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
        if (raw) {
          const parsed = JSON.parse(raw) as Entry<T>;
          this.map.set(key, parsed);
          e = parsed;
        }
      } catch {
        /* swallow JSON / quota errors */
      }
    }
    if (!e) return undefined;
    // Touch for LRU.
    this.map.delete(key);
    this.map.set(key, e);
    return e.value;
  }

  set(key: string, value: T): void {
    const bytes = approximateSize(value);
    this.map.set(key, { value, ts: Date.now(), bytes });
    this.evict();
    if (this.hydrate) {
      try {
        sessionStorage.setItem(
          STORAGE_PREFIX + key,
          JSON.stringify({ value, ts: Date.now(), bytes }),
        );
      } catch {
        /* over quota — ignore */
      }
    }
  }

  delete(key: string): void {
    this.map.delete(key);
    if (this.hydrate) {
      try {
        sessionStorage.removeItem(STORAGE_PREFIX + key);
      } catch {
        /* ignore */
      }
    }
  }

  private evict(): void {
    let total = 0;
    for (const e of this.map.values()) total += e.bytes;
    while (
      this.map.size > 0 &&
      (this.map.size > this.maxEntries || total > this.maxBytes)
    ) {
      const oldest = this.map.keys().next().value;
      if (!oldest) break;
      const e = this.map.get(oldest);
      this.map.delete(oldest);
      if (e) total -= e.bytes;
      if (this.hydrate) {
        try {
          sessionStorage.removeItem(STORAGE_PREFIX + oldest);
        } catch {
          /* ignore */
        }
      }
    }
  }
}

function approximateSize(value: unknown): number {
  try {
    return new Blob([JSON.stringify(value)]).size;
  } catch {
    return 1024;
  }
}

/** Shared cache singletons used across the app. */
export const geoCache = new Cache<unknown>(8, 64 * 1024 * 1024, false);
export const apiCache = new Cache<unknown>(64, 4 * 1024 * 1024, true);
