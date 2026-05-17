import { useEffect } from 'react';
import * as turf from '@turf/turf';
import type mapboxgl from 'mapbox-gl';
import { useDataStore } from '@/store/dataStore';
import { useMapStore } from '@/store/mapStore';
import { useUIStore } from '@/store/uiStore';
import { useHoverFeature } from '@/hooks/useHoverFeature';
import { LAYER_IDS, SOURCE_IDS, ZOOM } from '@/config/map.config';
import { THEME_PALETTES } from '@/config/theme.config';

interface Props {
  map: mapboxgl.Map | null;
  ready: boolean;
  /** Bumped by useMapboxMap when style is swapped, to re-add sources. */
  styleReloadKey: number;
}

/**
 * Renders Ohio county boundaries.
 *
 * Layers:
 *   counties-fill   — invisible, intercepts hover/click events.
 *   counties-line   — subtle stroke; thickens on hover via feature-state.
 *   counties-hover  — small accent overlay drawn over the active county.
 *   counties-label  — county name labels at low zoom.
 */
export function CountyLayer({ map, ready, styleReloadKey }: Props) {
  const counties = useDataStore((s) => s.counties);
  const countyIndex = useDataStore((s) => s.countyIndex);
  const showCounties = useMapStore((s) => s.layers.counties);
  const selectCounty = useMapStore((s) => s.selectCounty);
  const setHoverCounty = useMapStore((s) => s.setHoverCounty);
  const flyTo = useMapStore((s) => s.flyTo);
  const theme = useUIStore((s) => s.theme);

  // Add (or re-add after a style swap) the source + layers.
  useEffect(() => {
    if (!map || !ready || !counties) return;
    const palette = THEME_PALETTES[theme];

    // Ensure features have numeric ids so feature-state works.
    const data = {
      ...counties,
      features: counties.features.map((f, i) => ({ ...f, id: f.id ?? i + 1 })),
    };

    if (!map.getSource(SOURCE_IDS.counties)) {
      map.addSource(SOURCE_IDS.counties, {
        type: 'geojson',
        data,
        generateId: false,
        promoteId: undefined,
        tolerance: 0.5,
      });
    } else {
      (map.getSource(SOURCE_IDS.counties) as mapboxgl.GeoJSONSource).setData(data);
    }

    // Fill (transparent — hover hit-target).
    if (!map.getLayer(LAYER_IDS.countyFill)) {
      map.addLayer({
        id: LAYER_IDS.countyFill,
        type: 'fill',
        source: SOURCE_IDS.counties,
        paint: {
          'fill-color': 'transparent',
          'fill-opacity': 1,
        },
      });
    }

    // Hover wash for selection feedback.
    if (!map.getLayer(LAYER_IDS.countyHover)) {
      map.addLayer({
        id: LAYER_IDS.countyHover,
        type: 'fill',
        source: SOURCE_IDS.counties,
        paint: {
          'fill-color': palette.countyLineHover,
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            0.08,
            0,
          ],
          'fill-opacity-transition': { duration: 120, delay: 0 },
        },
      });
    }

    // Stroke.
    if (!map.getLayer(LAYER_IDS.countyLine)) {
      map.addLayer({
        id: LAYER_IDS.countyLine,
        type: 'line',
        source: SOURCE_IDS.counties,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            palette.countyLineHover,
            palette.countyLine,
          ],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            0.4,
            7,
            0.9,
            10,
            1.6,
            14,
            2.2,
          ],
          'line-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            0.65,
            10,
            0.85,
          ],
        },
      });
    }

    // Labels — only at low zoom levels so we don't compete with ZIP labels.
    if (!map.getLayer(LAYER_IDS.countyLabel)) {
      // Compute label points from polygon centroids — done once at add time.
      const labelFc = turf.featureCollection(
        counties.features.map((f) => {
          const c = turf.centerOfMass(f as turf.AllGeoJSON);
          c.properties = { name: f.properties.name };
          return c;
        }),
      );
      const labelSrcId = `${SOURCE_IDS.counties}-labels`;
      if (!map.getSource(labelSrcId)) {
        map.addSource(labelSrcId, { type: 'geojson', data: labelFc as never });
      }
      map.addLayer({
        id: LAYER_IDS.countyLabel,
        type: 'symbol',
        source: labelSrcId,
        maxzoom: ZOOM.zctaLabelMinZoom,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Inter Semi Bold', 'Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            5,
            10,
            8,
            12,
            10,
            14,
          ],
          'text-letter-spacing': 0.04,
          'text-padding': 4,
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': theme === 'dark' ? '#e2e8f0' : '#0f172a',
          'text-halo-color':
            theme === 'dark' ? 'rgba(11,18,32,0.85)' : 'rgba(255,255,255,0.9)',
          'text-halo-width': 1.2,
          'text-halo-blur': 0.4,
        },
      });
    }
  }, [map, ready, counties, theme, styleReloadKey]);

  // Visibility.
  useEffect(() => {
    if (!map || !ready) return;
    const vis = showCounties ? 'visible' : 'none';
    [LAYER_IDS.countyFill, LAYER_IDS.countyLine, LAYER_IDS.countyHover, LAYER_IDS.countyLabel].forEach(
      (id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
      },
    );
  }, [map, ready, showCounties]);

  // Hover handling — pushes hovered county to the store for the sidebar/legend.
  useHoverFeature(
    map,
    LAYER_IDS.countyFill,
    SOURCE_IDS.counties,
    undefined,
    (feature) => {
      if (!feature) {
        setHoverCounty(null);
        return;
      }
      const fips = feature.properties?.fips as string | undefined;
      const idx = fips ? countyIndex.get(fips) : undefined;
      setHoverCounty(idx ?? null);
    },
    [counties, countyIndex, styleReloadKey],
  );

  // Click-to-zoom + select.
  useEffect(() => {
    if (!map || !ready) return;
    const onClick = (e: mapboxgl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: [LAYER_IDS.countyFill],
      });
      const f = features[0];
      if (!f) return;
      const fips = f.properties?.fips as string;
      const summary = countyIndex.get(fips);
      if (summary) selectCounty(summary);
      const bb = turf.bbox(f as turf.AllGeoJSON);
      flyTo([bb[0], bb[1], bb[2], bb[3]], ZOOM.countyClickMaxZoom);
    };
    map.on('click', LAYER_IDS.countyFill, onClick);
    return () => {
      map.off('click', LAYER_IDS.countyFill, onClick);
    };
  }, [map, ready, countyIndex, selectCounty, flyTo]);

  return null;
}
