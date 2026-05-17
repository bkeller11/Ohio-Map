import { useEffect } from 'react';
import type mapboxgl from 'mapbox-gl';
import { buildChoroplethPaint } from '@/utils/colors';
import { useMapStore } from '@/store/mapStore';
import { LAYER_IDS } from '@/config/map.config';

/**
 * Pushes the active choropleth metric and opacity into the ZCTA fill layer's
 * paint properties whenever they change. Mapbox handles interpolation between
 * old and new color expressions over a short transition — no React work.
 */
export function useChoropleth(map: mapboxgl.Map | null, ready: boolean) {
  const metric = useMapStore((s) => s.metric);
  const opacity = useMapStore((s) => s.opacity);
  const choroplethOn = useMapStore((s) => s.layers.choropleth);

  useEffect(() => {
    if (!map || !ready) return;
    if (!map.getLayer(LAYER_IDS.zctaFill)) return;
    map.setPaintProperty(LAYER_IDS.zctaFill, 'fill-color', buildChoroplethPaint(metric));
    // Smooth recolor.
    map.setPaintProperty(LAYER_IDS.zctaFill, 'fill-color-transition', {
      duration: 350,
      delay: 0,
    });
  }, [map, ready, metric]);

  useEffect(() => {
    if (!map || !ready) return;
    if (!map.getLayer(LAYER_IDS.zctaFill)) return;
    const target = choroplethOn ? opacity : 0;
    map.setPaintProperty(LAYER_IDS.zctaFill, 'fill-opacity', target);
    map.setPaintProperty(LAYER_IDS.zctaFill, 'fill-opacity-transition', {
      duration: 250,
      delay: 0,
    });
  }, [map, ready, opacity, choroplethOn]);
}
