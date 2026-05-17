import type mapboxgl from 'mapbox-gl';
import { useChoropleth } from '@/hooks/useChoropleth';

/**
 * Pure side-effect component — exists so React Profiler can isolate
 * choropleth-related work.
 */
export function ChoroplethController({
  map,
  ready,
}: {
  map: mapboxgl.Map | null;
  ready: boolean;
}) {
  useChoropleth(map, ready);
  return null;
}
