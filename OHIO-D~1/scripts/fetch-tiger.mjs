// scripts/fetch-tiger.mjs
//
// Fetch and simplify TIGER/Line 2023 shapefiles for Ohio counties + nationwide
// ZCTAs, then write GeoJSON to `scripts/.cache/`. The build-zctas script joins
// the ZCTA file with ACS data to produce the final `public/data/` assets.
//
// Usage: `npm run data:tiger`
//
// Requirements: node>=18, npm install (mapshaper is a devDependency).

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.resolve(__dirname, '.cache');
mkdirSync(CACHE_DIR, { recursive: true });

const TIGER_BASE = 'https://www2.census.gov/geo/tiger/TIGER2023';
const COUNTY_ZIP = `${TIGER_BASE}/COUNTY/tl_2023_us_county.zip`;
const ZCTA_ZIP = `${TIGER_BASE}/ZCTA520/tl_2023_us_zcta520.zip`;

async function download(url, dest) {
  if (existsSync(dest)) {
    console.log(`[cache] ${path.basename(dest)} already downloaded`);
    return;
  }
  console.log(`[download] ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await import('node:fs/promises').then(({ writeFile }) => writeFile(dest, buf));
  console.log(`[ok]       ${path.basename(dest)} (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
}

function mapshaper(args) {
  // The mapshaper CLI is shipped via npm. We shell out so users can
  // override flags without recompiling code.
  console.log(`[mapshaper] ${args}`);
  execSync(`npx mapshaper ${args}`, { stdio: 'inherit' });
}

async function main() {
  const countyZip = path.join(CACHE_DIR, 'tl_2023_us_county.zip');
  const zctaZip = path.join(CACHE_DIR, 'tl_2023_us_zcta520.zip');

  await download(COUNTY_ZIP, countyZip);
  await download(ZCTA_ZIP, zctaZip);

  // Counties — filter to Ohio (FIPS 39), keep only fields we need, simplify.
  mapshaper(
    [
      `-i "${countyZip}"`,
      `-filter "STATEFP === '39'"`,
      `-rename-fields fips=GEOID,name=NAME,landAreaSqMi=ALAND`,
      `-each "landAreaSqMi = landAreaSqMi / 2589988"`,
      `-simplify 7% keep-shapes`,
      `-clean`,
      `-o format=geojson precision=0.00001 "${path.join(CACHE_DIR, 'counties.geojson')}"`,
    ].join(' '),
  );

  // ZCTAs — Ohio has ZIPs primarily in the 430-459 ZIP3 range. The TIGER ZCTA
  // file doesn't include a state column, so we filter by ZIP3.
  mapshaper(
    [
      `-i "${zctaZip}"`,
      `-filter "+ZCTA5CE20.substr(0,3) >= 430 && +ZCTA5CE20.substr(0,3) <= 459"`,
      `-rename-fields zip=ZCTA5CE20,landAreaSqMi=ALAND20`,
      `-each "landAreaSqMi = landAreaSqMi / 2589988"`,
      `-simplify 10% keep-shapes`,
      `-clean`,
      `-o format=geojson precision=0.00001 "${path.join(CACHE_DIR, 'zctas-raw.geojson')}"`,
    ].join(' '),
  );

  console.log('\nWrote:');
  console.log(`  ${path.join(CACHE_DIR, 'counties.geojson')}`);
  console.log(`  ${path.join(CACHE_DIR, 'zctas-raw.geojson')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
