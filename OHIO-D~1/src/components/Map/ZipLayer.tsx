import { useEffect } from 'react';
import * as turf from '@turf/turf';
import type mapboxgl from 'mapbox-gl';
import { useDataStore } from '@/store/dataStore';
import { useMapStore } from '@/store/mapStore';
import { useUIStore } from '@/store/uiStore';
import { useHoverFeature } from '@/hooks/useHoverFeature';
import { LAYER_IDS, SOURCE_IDS, ZOOM } from '@/config/map.config';
import { THEME_PALETTES } from '@/config/theme.config';
import { buildChoroplethPaint } from '@/utils/colors';

interface Props {
  map: mapboxgl.Map | null;
  ready: boolean;
  styleReloadKey: number;
}

/**
 * Renders ZCTA polygons with choropleth fill, hover stroke, optional heatmap,
 * and progressively-revealed labels.
 *
 * All polygons share one source. Layer minzoom is the lever that makes this
 * scale: at zoom < 8 the layer simply isn't drawn, so we never bear the cost
 * of tessellating thousands of polygons at the state view.
 */
export function ZipLayer({ map, ready, styleReloadKey }: Props) {
  const zctas = useDataStore((s) => s.zctas);
  const showZctas = useMapStore((s) => s.layers.zctas);
  const showHeatmap = useMapStore((s) => s.layers.heatmap);
  const metric = useMapStore((s) => s.metric);
  const opacity = useMapStore((s) => s.opacity);
  const selectZip = useMapStore((s) => s.selectZip);
  const setHoverZip = useMapStore((s) => s.setHoverZip);
  const setPointer = useMapStore((s) => s.setPointer);
  const flyTo = useMapStore((s) => s.flyTo);
  const theme = useUIStore((s) => s.theme);

  // Add sources / layers (also re-add on style swap).
  useEffect(() => {
    if (!map || !ready || !zctas) return;
    const palette = THEME_PALETTES[theme];

    const data = {
      ...zctas,
      features: zctas.features.map((f, i) => ({ ...f, id: f.id ?? i + 100000 })),
    };

    if (!map.getSource(SOURCE_IDS.zctas)) {
      map.addSource(SOURCE_IDS.zctas, {
        type: 'geojson',
        data,
        generateId: false,
        tolerance: 0.35,
        buffer: 32,
      });
    } else {
      (map.getSource(SOURCE_IDS.zctas) as mapboxgl.GeoJSONSource).setData(data);
    }

    // Order matters — insert fill below county strokes so labels stay readable.
    const beforeId = map.getLayer(LAYER_IDS.countyLine) ? LAYER_IDS.countyLine : undefined;

    if (!map.getLayer(LAYER_IDS.zctaFill)) {
      map.addLayer(
        {
          id: LAYER_IDS.zctaFill,
          type: 'fill',
          source: SOURCE_IDS.zctas,
          minzoom: ZOOM.zctaMinZoom,
          paint: {
            'fill-color': buildChoroplethPaint(metric),
            'fill-opacity': [
              'interpolate',
              ['linear'],
              ['zoom'],
              ZOOM.zctaMinZoom - 0.5,
              0,
              ZOOM.zctaMinZoom + 0.5,
              opacity,
            ],
            'fill-antialias': true,
          },
        },
        beforeId,
      );
    }

    if (!map.getLayer(LAYER_IDS.zctaLine)) {
      map.addLayer(
        {
          id: LAYER_IDS.zctaLine,
          type: 'line',
          source: SOURCE_IDS.zctas,
          minzoom: ZOOM.zctaMinZoom,
          paint: {
            'line-color': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              palette.zipLineHover,
              palette.zipLine,
            ],
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              2.2,
              0.5,
            ],
            'line-opacity': [
              'interpolate',
              ['linear'],
              ['zoom'],
              ZOOM.zctaMinZoom,
              0.35,
              13,
              0.85,
            ],
          },
        },
        beforeId,
      );
    }

    if (!map.getLayer(LAYER_IDS.zctaLabel)) {
      // Centroid label source built once.
      const labelFc = turf.featureCollection(
        zctas.features.map((f) => {
          const c = turf.centerOfMass(f as turf.AllGeoJSON);
          c.properties = { zip: f.properties.zip };
          return c;
        }),
      );
      const labelSrcId = `${SOURCE_IDS.zctas}-labels`;
      if (!map.getSource(labelSrcId)) {
        map.addSource(labelSrcId, { type: 'geojson', data: labelFc as never });
      }
      map.addLayer({
        id: LAYER_IDS.zctaLabel,
        type: 'symbol',
        source: labelSrcId,
        minzoom: ZOOM.zctaLabelMinZoom,
        layout: {
          'text-field': ['get', 'zip'],
          'text-font': ['Inter Medium', 'Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            ZOOM.zctaLabelMinZoom,
            10,
            14,
            13,
          ],
          'text-padding': 2,
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': theme === 'dark' ? '#e2e8f0' : '#0f172a',
          'text-halo-color':
            theme === 'dark' ? 'rgba(11,18,32,0.8)' : 'rgba(255,255,255,0.9)',
          'text-halo-width': 1.1,
        },
      });
    }

    // Heatmap layer — driven by population, weighted by selected metric.
    if (!map.getLayer(LAYER_IDS.zctaHeatmap)) {
      const heatSrcId = `${SOURCE_IDS.zctas}-points`;
      if (!map.getSource(heatSrcId)) {
        const pointFc = turf.featureCollection(
          zctas.features.map((f) => {
            const c = turf.centerOfMass(f as turf.AllGeoJSON);
            c.properties = { ...f.properties };
            return c;
          }),
        );
        map.addSource(heatSrcId, { type: 'geojson', data: pointFc as never });
      }
      map.addLayer(
        {
          id: LAYER_IDS.zctaHeatmap,
          type: 'heatmap',
          source: heatSrcId,
          maxzoom: 12,
          paint: {
            'heatmap-weight': [
              'interpolate',
              ['linear'],
              ['coalesce', ['get', 'population'], 0],
              0,
              0,
              5000,
              0.4,
              25000,
              1,
            ],
            'heatmap-intensity': [
              'interpolate',
              ['linear'],
              ['zoom'],
              4,
              0.4,
              10,
              1.6,
            ],
            'heatmap-color': [
              'interpolate',
              ['linear'],
              ['heatmap-density'],
              0,
              'rgba(15,23,42,0)',
              0.2,
              'rgba(59,130,246,0.4)',
              0.4,
              'rgba(99,102,241,0.55)',
              0.6,
              'rgba(217,70,239,0.7)',
              0.8,
              'rgba(244,114,182,0.8)',
              1,
              'rgba(251,191,36,0.95)',
            ],
            'heatmap-radius': [
              'interpolate',
              ['linear'],
              ['zoom'],
              4,
              12,
              10,
              42,
            ],
            'heatmap-opacity': 0.85,
          },
        },
        beforeId,
      );
    }
  }, [map, ready, zctas, theme, styleReloadKey, metric, opacity]);

  // Visibility toggles.
  useEffect(() => {
    if (!map || !ready) return;
    const vis = showZctas ? 'visible' : 'none';
    [LAYER_IDS.zctaFill, LAYER_IDS.zctaLine, LAYER_IDS.zctaLabel].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
    });
  }, [map, ready, showZctas]);

  useEffect(() => {
    if (!map || !ready) return;
    if (!map.getLayer(LAYER_IDS.zctaHeatmap)) return;
    map.setLayoutProperty(
      LAYER_IDS.zctaHeatmap,
      'visibility',
      showHeatmap ? 'visible' : 'none',
    );
  }, [map, ready, showHeatmap]);

  // Hover — also captures cursor for tooltip follow.
  useHoverFeature(
    map,
    LAYER_IDS.zctaFill,
    SOURCE_IDS.zctas,
    undefined,
    (feature, event) => {
      if (!feature || !event) {
        setHoverZip(null, undefined);
        return;
      }
      const props = feature.properties;
      if (props) {
        // GeoJSON properties come back as JSON-stringified for nested values
        // when using vector tiles. For plain GeoJSON they're already typed.
        setHoverZip(props as unknown as never, {
          x: event.originalEvent.clientX,
          y: event.originalEvent.clientY,
        });
      }
      setPointer({ x: event.originalEvent.clientX, y: event.originalEvent.clientY });
    },
    [zctas, styleReloadKey],
  );

  // Click — select + fit.
  useEffect(() => {
    if (!map || !ready) return;
    const onClick = (e: mapboxgl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: [LAYER_IDS.zctaFill],
      });
      const f = features[0];
      if (!f) return;
      const props = f.properties as unknown as never;
      selectZip(props);
      const bb = turf.bbox(f as turf.AllGeoJSON);
      flyTo([bb[0], bb[1], bb[2], bb[3]], ZOOM.zipClickMaxZoom);
    };
    map.on('click', LAYER_IDS.zctaFill, onClick);
    return () => {
      map.off('click', LAYER_IDS.zctaFill, onClick);
    };
  }, [map, ready, selectZip, flyTo]);

  return null;
}
