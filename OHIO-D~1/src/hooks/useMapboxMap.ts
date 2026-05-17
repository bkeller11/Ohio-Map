import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { ENV, INITIAL_CAMERA, OHIO_BBOX } from '@/config/map.config';
import { useUIStore } from '@/store/uiStore';

/**
 * Instantiates the Mapbox GL map, wires up theme-driven style swaps, and
 * returns a stable ref to the map instance plus a "loaded" flag.
 *
 * Style swaps preserve sources/layers via `idle` event re-application —
 * handled in the components that add layers.
 */
export function useMapboxMap(container: React.RefObject<HTMLDivElement>) {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [styleReloadKey, setStyleReloadKey] = useState(0);
  const theme = useUIStore((s) => s.theme);

  // Apply token once.
  useEffect(() => {
    if (!ENV.mapboxToken) {
      console.error(
        '[ODI] Missing VITE_MAPBOX_TOKEN — the map will not render. See .env.example.',
      );
    }
    mapboxgl.accessToken = ENV.mapboxToken;
  }, []);

  // Create map.
  useEffect(() => {
    if (!container.current || mapRef.current) return;
    const map = new mapboxgl.Map({
      container: container.current,
      style: theme === 'dark' ? ENV.styleDark : ENV.styleLight,
      center: INITIAL_CAMERA.center,
      zoom: INITIAL_CAMERA.zoom,
      bearing: INITIAL_CAMERA.bearing,
      pitch: INITIAL_CAMERA.pitch,
      maxBounds: [
        [OHIO_BBOX[0] - 2, OHIO_BBOX[1] - 1.5],
        [OHIO_BBOX[2] + 2, OHIO_BBOX[3] + 1.5],
      ],
      attributionControl: false,
      cooperativeGestures: false,
      antialias: true,
      hash: false,
      fadeDuration: 120,
    });

    map.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true, showCompass: true }),
      'top-right',
    );
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(
      new mapboxgl.ScaleControl({ maxWidth: 120, unit: 'imperial' }),
      'bottom-left',
    );

    map.on('load', () => setLoaded(true));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setLoaded(false);
    };
    // container is a stable ref — intentionally not in deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to theme changes by swapping the basemap style.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const url = theme === 'dark' ? ENV.styleDark : ENV.styleLight;
    map.setStyle(url);
    // After a style swap, layers/sources must be re-added; bump the key so
    // consumer effects (CountyLayer/ZipLayer) re-run.
    const reapply = () => {
      setStyleReloadKey((k) => k + 1);
      map.off('styledata', reapply);
    };
    map.on('styledata', reapply);
  }, [theme, loaded]);

  return { map: mapRef.current, loaded, styleReloadKey };
}
