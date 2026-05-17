// scripts/fetch-acs.mjs
//
// Fetch ACS 5-Year (2022) ZCTA-level demographic tables from the public
// Census API and write a flat JSON file at `scripts/.cache/acs-zcta.json`.
//
// Variables:
//   B01003_001E  Total population
//   B01002_001E  Median age
//   B19013_001E  Median household income
//   B19025_001E  Aggregate household income
//   B11016_001E  Total households (denominator for avg income)
//   B03002_003E  Not Hispanic, White alone
//   B03002_004E  Not Hispanic, Black alone
//   B03002_005E  Not Hispanic, American Indian / Alaska Native alone
//   B03002_006E  Not Hispanic, Asian alone
//   B03002_009E  Not Hispanic, Two or more races
//   B03002_007E  Not Hispanic, Native Hawaiian / Pacific Islander alone
//   B03002_008E  Not Hispanic, Some other race alone
//   B03002_012E  Hispanic or Latino, any race
//
// Usage: `npm run data:acs`

import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.resolve(__dirname, '.cache');
await mkdir(CACHE_DIR, { recursive: true });

const YEAR = process.env.ACS_YEAR || '2022';
const KEY = process.env.CENSUS_API_KEY || '';

const VARS = [
  'B01003_001E',
  'B01002_001E',
  'B19013_001E',
  'B19025_001E',
  'B11016_001E',
  'B03002_003E',
  'B03002_004E',
  'B03002_005E',
  'B03002_006E',
  'B03002_007E',
  'B03002_008E',
  'B03002_009E',
  'B03002_012E',
];

async function fetchAllZctaAcs() {
  const params = new URLSearchParams({
    get: ['NAME', ...VARS].join(','),
    for: 'zip code tabulation area:*',
  });
  if (KEY) params.set('key', KEY);
  const url = `https://api.census.gov/data/${YEAR}/acs/acs5?${params.toString()}`;
  console.log(`[acs] GET ${url.replace(KEY, 'KEY')}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Census API HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

function transform(rows) {
  const header = rows[0];
  const idxOf = (name) => header.indexOf(name);
  const zipIdx = idxOf('zip code tabulation area');
  const varIdx = Object.fromEntries(VARS.map((v) => [v, idxOf(v)]));

  const out = {};
  for (const row of rows.slice(1)) {
    const zip = row[zipIdx];
    if (!zip || !zip.startsWith('4')) continue; // Ohio ZIP prefix shortcut
    if (!(zip[1] === '3' || zip[1] === '4' || zip[1] === '5')) continue;
    const num = (v) => {
      const x = Number(v);
      return Number.isFinite(x) && x >= 0 ? x : null;
    };

    const pop = num(row[varIdx.B01003_001E]) ?? 0;
    const medAge = num(row[varIdx.B01002_001E]);
    const medInc = num(row[varIdx.B19013_001E]);
    const aggInc = num(row[varIdx.B19025_001E]);
    const households = num(row[varIdx.B11016_001E]);
    const avgIncome = households && households > 0 ? (aggInc ?? 0) / households : null;

    const white = num(row[varIdx.B03002_003E]) ?? 0;
    const black = num(row[varIdx.B03002_004E]) ?? 0;
    const native = num(row[varIdx.B03002_005E]) ?? 0;
    const asian = num(row[varIdx.B03002_006E]) ?? 0;
    const nhpi = num(row[varIdx.B03002_007E]) ?? 0;
    const other = num(row[varIdx.B03002_008E]) ?? 0;
    const multi = num(row[varIdx.B03002_009E]) ?? 0;
    const hispanic = num(row[varIdx.B03002_012E]) ?? 0;

    const pct = (n) => (pop > 0 ? (n / pop) * 100 : 0);

    out[zip] = {
      population: pop,
      medianAge: medAge ?? NaN,
      medianIncome: medInc ?? NaN,
      avgIncome: avgIncome ?? NaN,
      pctWhite: pct(white),
      pctBlack: pct(black),
      pctNative: pct(native),
      pctAsian: pct(asian),
      pctMultiracial: pct(multi),
      pctHispanic: pct(hispanic),
      pctOther: pct(other + nhpi),
    };
  }
  return out;
}

const rows = await fetchAllZctaAcs();
const data = transform(rows);
await writeFile(
  path.join(CACHE_DIR, 'acs-zcta.json'),
  JSON.stringify(data, null, 0),
);
console.log(`[acs] wrote ${Object.keys(data).length} Ohio ZCTAs to acs-zcta.json`);
