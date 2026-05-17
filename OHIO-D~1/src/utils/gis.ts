import * as turf from '@turf/turf';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { BBox, CountyDemographics, ZipDemographics } from '@/types';

/**
 * Compute a Mapbox-compatible bbox tuple from any GeoJSON geometry.
 */
export function featureBBox(
  feature: Feature<Polygon | MultiPolygon, unknown>,
): BBox {
  const bb = turf.bbox(feature);
  return [bb[0], bb[1], bb[2], bb[3]];
}

/**
 * Aggregate ZIP-level demographic stats into a county summary.
 *
 * Most metrics roll up as population-weighted averages — except `population`
 * (a sum) and `zipCount`.
 */
export function aggregateCountyStats(
  countyFips: string,
  countyName: string,
  zips: ZipDemographics[],
): CountyDemographics {
  if (zips.length === 0) {
    return {
      fips: countyFips,
      name: countyName,
      population: 0,
      medianAge: NaN,
      avgIncome: NaN,
      medianIncome: NaN,
      zipCount: 0,
    };
  }
  const totalPop = zips.reduce((s, z) => s + (z.population || 0), 0);
  const weighted = (key: keyof ZipDemographics) => {
    if (totalPop <= 0) return NaN;
    return (
      zips.reduce((sum, z) => {
        const v = z[key] as number;
        return Number.isFinite(v) ? sum + v * (z.population || 0) : sum;
      }, 0) / totalPop
    );
  };
  return {
    fips: countyFips,
    name: countyName,
    population: totalPop,
    medianAge: weighted('medianAge'),
    avgIncome: weighted('avgIncome'),
    medianIncome: weighted('medianIncome'),
    zipCount: zips.length,
  };
}

/**
 * Build an index of `countyFips -> demographics summary` from a ZIP feature
 * collection. Allows the sidebar to display county stats without hitting the
 * county GeoJSON properties (which we keep minimal).
 */
export function indexCountiesFromZips(
  zips: FeatureCollection<Polygon | MultiPolygon, ZipDemographics>,
): Map<string, CountyDemographics> {
  const buckets = new Map<string, ZipDemographics[]>();
  for (const f of zips.features) {
    const fips = f.properties.countyFips;
    if (!fips) continue;
    let arr = buckets.get(fips);
    if (!arr) {
      arr = [];
      buckets.set(fips, arr);
    }
    arr.push(f.properties);
  }
  const out = new Map<string, CountyDemographics>();
  for (const [fips, arr] of buckets) {
    out.set(fips, aggregateCountyStats(fips, arr[0]?.countyName ?? '', arr));
  }
  return out;
}

/**
 * Return whether a metric value is within (or below) a value threshold —
 * used by the heatmap weighting expression.
 */
export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
