import { useEffect, useRef } from 'react';
import { useMapboxMap } from '@/hooks/useMapboxMap';
import { CountyLayer } from './CountyLayer';
import { ZipLayer } from './ZipLayer';
import { ChoroplethController } from './ChoroplethController';
import { HoverTooltip } from './HoverTooltip';
import { Legend } from './Legend';
import { MapControls } from './MapControls';
import { useMapStore } from '@/store/mapStore';

/**
 * Top-level map host. Owns the canvas, instantiates the Mapbox map, mounts
 * GIS layers as side-effect components, and renders the floating chrome
 * (legend, controls, tooltip) above it.
 */
export function MapContainer() {
  const container = useRef<HTMLDivElement>(null);
  const { map, loaded, styleReloadKey } = useMapboxMap(container);
  const consumeFlyTo = useMapStore((s) => s.consumeFlyTo);

  // Drain pending flyTo requests from the store and animate the map.
  useEffect(() => {
    if (!map || !loaded) return;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      const v = consumeFlyTo();
      if (v) {
        const [w, s, e, n] = v.bbox;
        map.fitBounds(
          [
            [w, s],
            [e, n],
          ],
          {
            padding: 64,
            duration: 900,
            maxZoom: v.maxZoom ?? 12,
            essential: true,
          },
        );
      }
      requestAnimationFrame(tick);
    };
    const id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [map, loaded, consumeFlyTo]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={container}
        className="absolute inset-0"
        role="application"
        aria-label="Ohio demographic map"
      />
      <CountyLayer map={map} ready={loaded} styleReloadKey={styleReloadKey} />
      <ZipLayer map={map} ready={loaded} styleReloadKey={styleReloadKey} />
      <ChoroplethController map={map} ready={loaded} />
      <Legend />
      <MapControls map={map} />
      <HoverTooltip />
    </div>
  );
}

export default MapContainer;
