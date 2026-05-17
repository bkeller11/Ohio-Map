# Ohio Demographic Intelligence (ODI)

A production-grade interactive demographic mapping platform for the state of Ohio, built on Mapbox GL JS, React, TypeScript, Vite, Tailwind, Framer Motion, Zustand, and TanStack Query. The data layer is fed by US Census ACS 5-Year tables joined to TIGER/Line 2023 ZCTA polygons at build time.

The application renders Ohio counties at the state view and progressively reveals ZIP code tabulation areas (ZCTAs) as the user zooms in. Every polygon carries a complete demographic payload — population, density, age, income, race and ethnicity — and a choropleth controller lets analysts re-color the map across eight metrics in a single GPU-side frame.

## Feature highlights

- County and ZCTA layers with smooth zoom-based disclosure.
- Eight live choropleth metrics with animated transitions and a dynamic legend.
- Cursor-following glassmorphism tooltip with viewport edge detection and mini bar charts.
- Population heatmap overlay derived from ZCTA centroids.
- Premium analytics sidebar: search (ZIPs + counties), layer toggles, opacity slider, ZIP insights, county rollups, comparison mode for up to four ZIPs, saved views, CSV export, dark/light theme.
- Time-series sparkline for median household income drawn from the live Census ACS API.
- Code-split bundle: Mapbox loads in parallel with the React shell.
- Responsive layout with mobile-friendly collapsible sidebar.

## Quick start

```bash
git clone <repo>
cd ohio-demographic-intelligence
npm install
cp .env.example .env          # add your Mapbox token
npm run data:all              # pulls TIGER + ACS, writes public/data/*.geojson
npm run dev
```

`npm run data:all` requires only Node 18+; it downloads ~150 MB of TIGER zips on the first run (cached after that). Builds the runtime GeoJSON in 6-10 seconds on a modern laptop.

## Environment variables

```dotenv
VITE_MAPBOX_TOKEN=pk.your_mapbox_token
VITE_MAPBOX_STYLE_LIGHT=mapbox://styles/mapbox/light-v11
VITE_MAPBOX_STYLE_DARK=mapbox://styles/mapbox/dark-v11
VITE_CENSUS_API_KEY=          # optional, raises ACS rate limit
VITE_DATA_BASE_URL=/data      # override if hosting GeoJSON on a CDN
VITE_ZCTA_TILES_URL=          # set for vector-tile mode (see Scaling)
```

## Data pipeline

The pipeline is three scripts under `scripts/`:

1. `fetch-tiger.mjs` — downloads `tl_2023_us_county.zip` and `tl_2023_us_zcta520.zip` from the Census Bureau, filters to Ohio (FIPS 39 for counties, ZIP3 430–459 for ZCTAs), and simplifies geometry with `mapshaper -simplify 7%/10% keep-shapes`. Output: `scripts/.cache/counties.geojson`, `scripts/.cache/zctas-raw.geojson`.
2. `fetch-acs.mjs` — calls `https://api.census.gov/data/2022/acs/acs5` for ZCTA-level population, median age, income, and race tables (B01003, B01002, B19013, B19025, B11016, B03002). Output: `scripts/.cache/acs-zcta.json`.
3. `build-zctas.mjs` — spatial-joins each ZCTA centroid to a county, folds ACS attributes into properties, computes density from TIGER ALAND, and emits the runtime GeoJSON to `public/data/`.

Run them individually with `npm run data:tiger`, `npm run data:acs`, `npm run data:build`, or all three with `npm run data:all`.

### Why not runtime joins?

Runtime joins cost ~70 ms per ZCTA pass and force every client to download both the ACS payload and the geometry. Build-time joining gives the browser one self-contained GeoJSON it can stream into Mapbox without parsing two formats.

### Switching to vector tiles

For pan/zoom performance at multi-state scale, generate MBTiles with `bash scripts/tippecanoe.sh` and host them via `tileserver-gl`, `pmtiles`, or a Mapbox tileset. Then set `VITE_ZCTA_TILES_URL` and replace the GeoJSON `addSource` call in `ZipLayer.tsx` with a vector source. The rest of the application keeps working unchanged — `feature-state` and paint expressions are identical for vector tiles.

## Architecture

```
   ┌──────────── React shell ─────────────┐
   │   Sidebar  │ MapContainer (lazy)     │
   │            │                         │
   │   stores   │   Mapbox GL canvas      │
   │            │   ├── CountyLayer       │
   │            │   ├── ZipLayer          │
   │            │   ├── ChoroplethCtrl    │
   │            │   ├── Legend            │
   │            │   ├── MapControls       │
   │            │   └── HoverTooltip      │
   └──────────────────────────────────────┘
              │
              ▼
   Zustand stores       React Query
   (mapStore,           (counties, ZCTAs,
    dataStore,           ACS series)
    uiStore)
              │
              ▼
   geo.service / census.api  →  cache.service (LRU)
```

- **State layer:** three Zustand stores. `mapStore` holds runtime map state (active metric, hover/selection, fly-to queue). `dataStore` holds the immutable feature collections and derived indexes. `uiStore` is persisted via Zustand's `persist` middleware and stores theme + saved views.
- **Data layer:** React Query owns the lifecycle of network fetches; the data store mirrors final results so map components subscribe with narrow selectors and avoid React-Query re-render churn.
- **Map layer:** `useMapboxMap` instantiates the map and re-emits a `styleReloadKey` when the basemap is swapped (theme toggle), letting layer effects re-attach.
- **Hover layer:** `useHoverFeature` uses Mapbox `setFeatureState` rather than React state — paint expressions react via `['feature-state','hover']`. Hover updates are sub-frame.
- **Choropleth layer:** `useChoropleth` rewrites a single `fill-color` paint expression when the active metric changes. Mapbox handles the GPU interpolation between expressions.

## Performance strategy

- ZCTA layer declares `minzoom: 8`. Below that we don't tessellate ZIP polygons at all.
- All hover state lives on the GL side (`feature-state`). React never re-renders for hover transitions.
- `useDeferredValue` on search input keeps the UI responsive during fast typing.
- Mapbox bundle is split into its own chunk and lazy-loaded behind `Suspense`.
- Memoized leaf components (`MiniBar`, `HoverTooltip`, `DemographicBars`) keep render cost bounded.
- React Query caches ACS series for the lifetime of the session (`staleTime: 30 min`, `gcTime: 1 hr`).
- An LRU cache (`services/cache.service.ts`) memoizes GeoJSON in memory and ACS payloads in `sessionStorage`.
- Tile-based path is documented for production deploys at >1 state of coverage.

## Folder map

```
src/
├── components/Map/        Mapbox-driven layers, tooltip, legend, controls
├── components/Sidebar/    Search, choropleth selector, insights, comparison
├── components/Charts/     Sparkline + race/ethnicity bars
├── components/UI/         GlassCard, IconButton, MiniBar, ThemeToggle
├── hooks/                 Reusable map / debounce / responsive hooks
├── services/              Census API, geo loader, LRU cache
├── store/                 Three Zustand slices
├── utils/                 Color interpolation, formatters, GIS helpers, CSV
├── config/                Map config, choropleth definitions, theme palette
├── types/                 GeoJSON-typed demographic schemas
└── styles/                Tailwind base + glassmorphism primitives
scripts/                   Data pipeline (TIGER + ACS + build)
public/data/               Runtime GeoJSON (produced by the pipeline)
```

## Deploy to Vercel

1. `vercel link`
2. Add `VITE_MAPBOX_TOKEN` (and optionally `VITE_CENSUS_API_KEY`) in **Project → Settings → Environment Variables**.
3. Push to your linked git branch — the included `vercel.json` configures the build command, output directory, and immutable cache headers for `/data/*.geojson` and hashed assets.
4. `vercel --prod` if deploying directly from the CLI.

## Deploy to Netlify

1. `netlify link` (or **Add new site → Import from Git**).
2. In **Site settings → Environment variables**, add `VITE_MAPBOX_TOKEN` and any optional vars.
3. The included `netlify.toml` sets the build command, publish directory, SPA fallback, and the same immutable cache headers as the Vercel config.
4. `netlify deploy --prod`.

## Scalability recommendations

- **Vector tiles** are the natural next step. Use `tippecanoe` (see `scripts/tippecanoe.sh`) to bake an MBTiles file, host it via `pmtiles` for static-CDN delivery, then point `VITE_ZCTA_TILES_URL` at the bucket. Replace the GeoJSON source in `ZipLayer.tsx` with a `vector` source.
- **Server-side rollups.** When the ZCTA count crosses tens of thousands, move the spatial join out of `build-zctas.mjs` and into a PostGIS pipeline. Output the same property schema and your runtime code is unchanged.
- **Edge cache.** Both Vercel and Netlify configs declare `Cache-Control: immutable` for hashed assets and the data folder. Bust the cache by versioning the filename (`ohio-zctas.v2.geojson`).
- **WebGPU map.** Mapbox GL JS v3 supports the new globe view. If you target a national rollout, swap the projection and increase fade duration to mask tile loads.
- **Worker-based parsing.** For collections >20 MB, parse JSON inside a Web Worker (Vite + `?worker` import) so the main thread keeps painting.

## Future enterprise enhancements

- ZIP-level rent and home-value tables (ACS B25064, B25077).
- Drive-time isochrone overlays via Mapbox Isochrone API.
- Drag-to-define custom polygon → aggregate stats inside the polygon.
- Time-slider comparing ACS vintages 2010-2022 with morphing fills.
- Workspaces: per-user persisted layer stacks synced to a backend (Supabase / Firestore).
- Embedded report export to PDF via `print-to-pdf` route.
- Auth-gated metrics for proprietary datasets (consumer spending, foot traffic).

## License

Public-domain data sourced from the US Census Bureau (TIGER/Line 2023, ACS 5-Year). Application code is under the MIT License unless your organization specifies otherwise.
