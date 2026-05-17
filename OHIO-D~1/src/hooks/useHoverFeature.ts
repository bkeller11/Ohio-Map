import { useEffect, useRef } from 'react';
import type mapboxgl from 'mapbox-gl';

/**
 * Track the currently hovered feature on a Mapbox layer using `feature-state`.
 *
 * Why feature-state and not React state?
 * - Setting `feature-state` only marks one feature dirty in the tile system.
 * - Paint expressions can read state without re-running the whole layer
 *   composition pipeline.
 * - The hover paint update is sub-millisecond — feels truly native.
 */
export function useHoverFeature<T>(
  map: mapboxgl.Map | null,
  layerId: string,
  sourceId: string,
  sourceLayer: string | undefined,
  onHover: (
    feature: mapboxgl.MapboxGeoJSONFeature | null,
    event: mapboxgl.MapMouseEvent | null,
  ) => void,
  _deps: unknown[] = [],
) {
  const hoveredIdRef = useRef<string | number | null>(null);

  useEffect(() => {
    if (!map) return;
    const setState = (id: string | number | null, hover: boolean) => {
      if (id === null || id === undefined) return;
      const params: { source: string; id: string | number; sourceLayer?: string } = {
        source: sourceId,
        id,
      };
      if (sourceLayer) params.sourceLayer = sourceLayer;
      try {
        map.setFeatureState(params, { hover });
      } catch {
        /* feature may have been unloaded from a tile */
      }
    };

    const onMove = (e: mapboxgl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point, { layers: [layerId] });
      const next = features[0];
      const prev = hoveredIdRef.current;
      if (next?.id === prev) {
        // Update pointer for tooltip follow.
        onHover(next, e);
        return;
      }
      if (prev !== null) setState(prev, false);
      if (next?.id !== undefined) {
        hoveredIdRef.current = next.id;
        setState(next.id, true);
        map.getCanvas().style.cursor = 'pointer';
      } else {
        hoveredIdRef.current = null;
        map.getCanvas().style.cursor = '';
      }
      onHover(next ?? null, e);
    };

    const onLeave = () => {
      if (hoveredIdRef.current !== null) setState(hoveredIdRef.current, false);
      hoveredIdRef.current = null;
      map.getCanvas().style.cursor = '';
      onHover(null, null);
    };

    map.on('mousemove', layerId, onMove);
    map.on('mouseleave', layerId, onLeave);
    return () => {
      map.off('mousemove', layerId, onMove);
      map.off('mouseleave', layerId, onLeave);
    };
    // We intentionally re-bind whenever layer becomes available; consumers
    // pass `_deps` to invalidate on style swap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, layerId, sourceId, sourceLayer, ..._deps]);

  // Used to clear hover programmatically (e.g. when leaving the canvas).
  return {
    clear: () => {
      if (!map || hoveredIdRef.current === null) return;
      try {
        map.setFeatureState(
          { source: sourceId, id: hoveredIdRef.current, sourceLayer },
          { hover: false },
        );
      } catch {
        /* ignore */
      }
      hoveredIdRef.current = null;
    },
  };
}
