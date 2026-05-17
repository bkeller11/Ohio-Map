/**
 * Light wrapper around the US Census ACS 5-Year API.
 *
 * Most projects will join Census data at *build time* (see
 * `scripts/fetch-acs.mjs`), so this client is provided for runtime drill-down
 * use cases — for example, fetching a historical series for a single ZCTA so
 * the comparison panel can chart median income year over year.
 */
import { apiCache } from './cache.service';
import { ENV } from '@/config/map.config';

const CENSUS_BASE = 'https://api.census.gov/data';

export interface AcsQuery {
  /** Vintage year (e.g. 2022). */
  year: number;
  /** Variable IDs (e.g. ['B19013_001E']). */
  variables: string[];
  /** Geography level — only ZCTA / county supported here. */
  for: { level: 'zcta' | 'county'; ids: string[] };
}

export interface AcsRecord {
  geoid: string;
  values: Record<string, number | null>;
}

/** Internal: parse the row-based response into typed records. */
function parseAcsResponse(rows: string[][], variables: string[]): AcsRecord[] {
  if (!rows.length) return [];
  const header = rows[0];
  const geoIdx = header.findIndex(
    (h) => h === 'zip code tabulation area' || h === 'county' || h === 'GEO_ID',
  );
  const varIdx = variables.map((v) => header.indexOf(v));
  return rows.slice(1).map((row) => {
    const values: Record<string, number | null> = {};
    variables.forEach((v, i) => {
      const raw = row[varIdx[i]];
      const num = raw == null ? null : Number(raw);
      values[v] = Number.isFinite(num) ? (num as number) : null;
    });
    return { geoid: row[geoIdx], values };
  });
}

export async function queryAcs({ year, variables, for: target }: AcsQuery): Promise<AcsRecord[]> {
  const cacheKey = `acs:${year}:${variables.join(',')}:${target.level}:${target.ids.join(',')}`;
  const cached = apiCache.get(cacheKey) as AcsRecord[] | undefined;
  if (cached) return cached;

  const get = ['NAME', ...variables].join(',');
  const params = new URLSearchParams({ get });
  if (target.level === 'zcta') {
    params.set('for', `zip code tabulation area:${target.ids.join(',') || '*'}`);
  } else {
    params.set('for', `county:${target.ids.join(',') || '*'}`);
    params.set('in', 'state:39');
  }
  if (ENV.censusApiKey) params.set('key', ENV.censusApiKey);

  const url = `${CENSUS_BASE}/${year}/acs/acs5?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Census API error ${res.status}: ${await res.text()}`);
  }
  const rows = (await res.json()) as string[][];
  const records = parseAcsResponse(rows, variables);
  apiCache.set(cacheKey, records);
  return records;
}

/**
 * Helper: fetch median income time series for one ZCTA across vintages.
 * Used by the comparison / time-series feature in the sidebar.
 */
export async function fetchMedianIncomeSeries(
  zcta: string,
  years = [2018, 2019, 2020, 2021, 2022],
): Promise<{ year: number; value: number | null }[]> {
  const result = await Promise.all(
    years.map(async (year) => {
      try {
        const recs = await queryAcs({
          year,
          variables: ['B19013_001E'],
          for: { level: 'zcta', ids: [zcta] },
        });
        return { year, value: recs[0]?.values.B19013_001E ?? null };
      } catch {
        return { year, value: null };
      }
    }),
  );
  return result;
}
