/**
 * Demographic types — every metric our app understands.
 *
 * The shape mirrors what `scripts/build-zctas.mjs` writes into each ZCTA
 * GeoJSON feature's `properties`, so the runtime can rely on these fields
 * without runtime joins.
 */

/** All metrics that the choropleth can color by. */
export type ChoroplethMetric =
  | 'avgIncome'
  | 'medianIncome'
  | 'populationDensity'
  | 'medianAge'
  | 'pctWhite'
  | 'pctBlack'
  | 'pctHispanic'
  | 'pctAsian';

/** Race & ethnicity breakdown, all percentages 0–100. */
export interface RaceBreakdown {
  pctWhite: number;
  pctBlack: number;
  pctHispanic: number;
  pctAsian: number;
  pctNative: number;
  pctMultiracial: number;
  pctOther: number;
}

/** Demographic record for a single ZCTA. */
export interface ZipDemographics extends RaceBreakdown {
  zip: string;
  countyFips: string;
  countyName: string;
  population: number;
  /** People per square mile. */
  populationDensity: number;
  medianAge: number;
  avgIncome: number;
  medianIncome: number;
  /** Land area in square miles (cached for density recompute). */
  landAreaSqMi: number;
}

/** Aggregated demographic record for a county. */
export interface CountyDemographics {
  fips: string;
  name: string;
  population: number;
  medianAge: number;
  avgIncome: number;
  medianIncome: number;
  zipCount: number;
}
