import type { CountyFeatureCollection, ZipFeatureCollection } from '@/types';
import { DATA_URLS } from '@/config/map.config';
import { geoCache } from './cache.service';

/**
 * Load a GeoJSON file with caching. Streaming the body through Response.json()
 * is the fastest path in modern browsers — it parses on a worker.
 *
 * For very large collections (>20 MB), consider switching to vector tiles
 * and removing this service from the load path entirely.
 */
async function loadGeoJson<T>(url: string, etagKey: string): Promise<T> {
  const cached = geoCache.get(etagKey) as T | undefined;
  if (cached) return cached;
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) {
    throw new Error(
      `Failed to load GeoJSON from ${url} — ${res.status} ${res.statusText}`,
    );
  }
  const json = (await res.json()) as T;
  geoCache.set(etagKey, json);
  return json;
}

export const geoService = {
  loadCounties(): Promise<CountyFeatureCollection> {
    return loadGeoJson<CountyFeatureCollection>(DATA_URLS.counties, 'counties:v1');
  },
  loadZctas(): Promise<ZipFeatureCollection> {
    return loadGeoJson<ZipFeatureCollection>(DATA_URLS.zctas, 'zctas:v1');
  },
};
