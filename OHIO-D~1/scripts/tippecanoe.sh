#!/usr/bin/env bash
# Build optimized vector tiles for the ZCTA dataset.
#
# Requires `tippecanoe` to be installed (https://github.com/felt/tippecanoe).
# Tile output goes to ./tiles/ohio-zctas.mbtiles. Serve with `tileserver-gl` or
# upload to your Mapbox account / pmtiles host.
set -euo pipefail

SRC="${1:-public/data/ohio-zctas.geojson}"
OUT="${2:-tiles/ohio-zctas.mbtiles}"
mkdir -p "$(dirname "$OUT")"

# --drop-densest-as-needed keeps the tile size within limits on dense cities.
# -zg lets tippecanoe pick a smart max zoom; --read-parallel speeds up large
# inputs.
tippecanoe \
  -zg --drop-densest-as-needed \
  --read-parallel \
  --coalesce-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --layer=zctas \
  -o "$OUT" \
  --force \
  "$SRC"

echo "Wrote $OUT"
