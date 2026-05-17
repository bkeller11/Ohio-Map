import type { BBox } from '@/types';

/**
 * Static map configuration. Adjust these constants to retarget the app to
 * another state — they're the *only* hard-coded geographic assumptions.
 */

/** Ohio bounding box (rough), used for fitBounds + clamping. */
export const OHIO_BBOX: BBox = [-84.82, 38.4, -80.52, 41.98];

/** Initial camera. Selected to frame Ohio comfortably on a 16:9 viewport. */
export const INITIAL_CAMERA = {
  center: [-82.79, 40.36] as [number, number],
  zoom: 6.6,
  bearing: 0,
  pitch: 0,
} as const;

/** Map zoom thresholds that drive progressive disclosure. */
export const ZOOM = {
  /** Below this, ZCTAs are fully hidden via layer minzoom. */
  zctaMinZoom: 8,
  /** Below this, ZCTA labels are hidden. */
  zctaLabelMinZoom: 11,
  /** When a county is clicked, fit-bounds is allowed to reach this zoom. */
  countyClickMaxZoom: 10,
  /** When a ZIP is selected, fit-bounds is allowed to reach this zoom. */
  zipClickMaxZoom: 13,
} as const;

/** Source / layer ids — referenced by Mapbox event handlers. */
export const SOURCE_IDS = {
  counties: 'counties-src',
  zctas: 'zctas-src',
} as const;

export const LAYER_IDS = {
  countyFill: 'counties-fill',
  countyLine: 'counties-line',
  countyHover: 'counties-hover',
  countyLabel: 'counties-label',
  zctaFill: 'zctas-fill',
  zctaLine: 'zctas-line',
  zctaHover: 'zctas-hover',
  zctaLabel: 'zctas-label',
  zctaHeatmap: 'zctas-heatmap',
} as const;

/** Resolved env helpers. */
export const ENV = {
  mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN as string,
  styleLight:
    (import.meta.env.VITE_MAPBOX_STYLE_LIGHT as string) ||
    'mapbox://styles/mapbox/light-v11',
  styleDark:
    (import.meta.env.VITE_MAPBOX_STYLE_DARK as string) ||
    'mapbox://styles/mapbox/dark-v11',
  censusApiKey: (import.meta.env.VITE_CENSUS_API_KEY as string) || '',
  dataBaseUrl: (import.meta.env.VITE_DATA_BASE_URL as string) || '/data',
  zctaTilesUrl: (import.meta.env.VITE_ZCTA_TILES_URL as string) || '',
} as const;

/** Asset paths derived from env. */
export const DATA_URLS = {
  counties: `${ENV.dataBaseUrl}/ohio-counties.geojson`,
  zctas: `${ENV.dataBaseUrl}/ohio-zctas.geojson`,
} as const;
