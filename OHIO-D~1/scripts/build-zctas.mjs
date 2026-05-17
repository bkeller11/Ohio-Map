// scripts/build-zctas.mjs
//
// Join ACS demographic records to ZCTA geometries, attribute each ZCTA to its
// dominant Ohio county (via spatial join), then write the runtime files:
//   public/data/ohio-counties.geojson
//   public/data/ohio-zctas.geojson
//
// This is the final step in the data pipeline. Run after `data:tiger` and
// `data:acs`. Total wall time is typically 6-10 seconds.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.resolve(__dirname, '.cache');
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'data');
await mkdir(OUT_DIR, { recursive: true });

// Tiny ray-casting point-in-polygon used for the spatial join (no Turf in
// scripts to avoid pulling the runtime into Node).
function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0],
      yi = ring[i][1];
    const xj = ring[j][0],
      yj = ring[j][1];
    const intersect =
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(pt, geom) {
  if (geom.type === 'Polygon') {
    if (!pointInRing(pt, geom.coordinates[0])) return false;
    for (let i = 1; i < geom.coordinates.length; i++) {
      if (pointInRing(pt, geom.coordinates[i])) return false;
    }
    return true;
  }
  if (geom.type === 'MultiPolygon') {
    return geom.coordinates.some((poly) =>
      pointInPolygon(pt, { type: 'Polygon', coordinates: poly }),
    );
  }
  return false;
}

// Approximate centroid — fine for spatial join hit-testing (we don't need
// "true" centroid since most ZCTAs lie entirely within one county).
function approximateCentroid(geom) {
  const acc = [0, 0, 0];
  const walk = (ring) => {
    for (const [x, y] of ring) {
      acc[0] += x;
      acc[1] += y;
      acc[2]++;
    }
  };
  if (geom.type === 'Polygon') geom.coordinates.forEach(walk);
  else if (geom.type === 'MultiPolygon')
    geom.coordinates.forEach((poly) => poly.forEach(walk));
  return [acc[0] / acc[2], acc[1] / acc[2]];
}

async function readJson(p) {
  return JSON.parse(await readFile(p, 'utf8'));
}

const counties = await readJson(path.join(CACHE_DIR, 'counties.geojson'));
const zctas = await readJson(path.join(CACHE_DIR, 'zctas-raw.geojson'));
const acs = await readJson(path.join(CACHE_DIR, 'acs-zcta.json'));

console.log(
  `[build] counties=${counties.features.length} zctas=${zctas.features.length} acs=${Object.keys(acs).length}`,
);

// Build a quick bbox index of counties to skip obvious non-matches.
const countyBoxes = counties.features.map((c) => {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const walk = (ring) => {
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  };
  const g = c.geometry;
  if (g.type === 'Polygon') g.coordinates.forEach(walk);
  else if (g.type === 'MultiPolygon')
    g.coordinates.forEach((poly) => poly.forEach(walk));
  return { feature: c, bbox: [minX, minY, maxX, maxY] };
});

function findCounty(pt) {
  for (const { feature, bbox } of countyBoxes) {
    if (pt[0] < bbox[0] || pt[0] > bbox[2]) continue;
    if (pt[1] < bbox[1] || pt[1] > bbox[3]) continue;
    if (pointInPolygon(pt, feature.geometry)) return feature;
  }
  return null;
}

// Decorate ZCTAs with ACS attributes + county info.
let joined = 0;
let acsMatched = 0;
for (const f of zctas.features) {
  const zip = f.properties.zip ?? f.properties.ZCTA5CE20;
  const landAreaSqMi = f.properties.landAreaSqMi ?? 0;
  const a = acs[zip];
  const pt = approximateCentroid(f.geometry);
  const county = findCounty(pt);
  if (county) joined++;
  if (a) acsMatched++;

  const population = a?.population ?? 0;
  const density = landAreaSqMi > 0 ? population / landAreaSqMi : 0;

  f.properties = {
    zip,
    countyFips: county?.properties.fips ?? '',
    countyName: county?.properties.name ?? '',
    population,
    populationDensity: density,
    landAreaSqMi,
    medianAge: a?.medianAge ?? NaN,
    medianIncome: a?.medianIncome ?? NaN,
    avgIncome: a?.avgIncome ?? NaN,
    pctWhite: a?.pctWhite ?? 0,
    pctBlack: a?.pctBlack ?? 0,
    pctNative: a?.pctNative ?? 0,
    pctAsian: a?.pctAsian ?? 0,
    pctMultiracial: a?.pctMultiracial ?? 0,
    pctHispanic: a?.pctHispanic ?? 0,
    pctOther: a?.pctOther ?? 0,
  };
}

// Minimal county properties — full demographic rollups happen in-app from ZIP
// data so this file stays small.
for (const f of counties.features) {
  f.properties = {
    fips: f.properties.fips,
    name: f.properties.name,
  };
}

await writeFile(
  path.join(OUT_DIR, 'ohio-counties.geojson'),
  JSON.stringify(counties),
);
await writeFile(
  path.join(OUT_DIR, 'ohio-zctas.geojson'),
  JSON.stringify(zctas),
);

console.log(
  `[build] joined ${joined}/${zctas.features.length} ZCTAs to counties; ACS-matched ${acsMatched}.`,
);
console.log(`[build] wrote ${path.join(OUT_DIR, 'ohio-counties.geojson')}`);
console.log(`[build] wrote ${path.join(OUT_DIR, 'ohio-zctas.geojson')}`);
