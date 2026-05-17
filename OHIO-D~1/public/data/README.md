# Runtime data

This folder is filled by the data pipeline:

```bash
npm run data:all
```

It writes two files:

- `ohio-counties.geojson` — Ohio's 88 counties, simplified to ~7%. Carries `fips` and `name` properties only; demographic rollups are computed in the browser from the ZCTA payload.
- `ohio-zctas.geojson` — every ZCTA in Ohio with ACS demographic attributes joined into the feature `properties`.

If you want to skip the pipeline locally and use canned data, drop pre-built versions of these files here and the app will run without any of the `scripts/.cache/` artifacts.
