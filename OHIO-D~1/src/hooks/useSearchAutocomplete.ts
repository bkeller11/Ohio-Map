import { useDeferredValue, useMemo, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import type { ZipFeature, CountyFeature } from '@/types';

export type SearchResult =
  | { kind: 'zip'; feature: ZipFeature; label: string; sub: string }
  | { kind: 'county'; feature: CountyFeature; label: string; sub: string };

/**
 * Autocomplete over ZIPs + counties.
 *
 * - Uses `useDeferredValue` so React can fall back to the previous result
 *   list while a heavy query is computed during a fast type-stream.
 * - Bounded to MAX_RESULTS so the dropdown is always render-light.
 * - Ranks exact ZIP prefix matches above substring matches.
 */
const MAX_RESULTS = 12;

export function useSearchAutocomplete() {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const counties = useDataStore((s) => s.counties);
  const zctas = useDataStore((s) => s.zctas);

  const results: SearchResult[] = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q || (!counties && !zctas)) return [];

    const out: SearchResult[] = [];
    if (zctas) {
      const exact: SearchResult[] = [];
      const sub: SearchResult[] = [];
      for (const f of zctas.features) {
        const z = f.properties.zip;
        if (z.startsWith(q)) {
          exact.push({
            kind: 'zip',
            feature: f as ZipFeature,
            label: z,
            sub: f.properties.countyName ? `${f.properties.countyName} County` : '',
          });
        } else if (
          q.length >= 3 &&
          (z.includes(q) || f.properties.countyName?.toLowerCase().includes(q))
        ) {
          sub.push({
            kind: 'zip',
            feature: f as ZipFeature,
            label: z,
            sub: f.properties.countyName ? `${f.properties.countyName} County` : '',
          });
        }
        if (exact.length >= MAX_RESULTS) break;
      }
      out.push(...exact, ...sub);
    }
    if (counties) {
      for (const f of counties.features) {
        if (f.properties.name?.toLowerCase().startsWith(q)) {
          out.push({
            kind: 'county',
            feature: f as CountyFeature,
            label: `${f.properties.name} County`,
            sub: `FIPS ${f.properties.fips}`,
          });
        }
      }
    }
    return out.slice(0, MAX_RESULTS);
  }, [deferred, counties, zctas]);

  return { query, setQuery, results, isStale: deferred !== query };
}
