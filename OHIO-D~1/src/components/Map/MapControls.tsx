import { Compass, Crosshair, Layers, Maximize2 } from 'lucide-react';
import type mapboxgl from 'mapbox-gl';
import { IconButton } from '@/components/UI/IconButton';
import { useMapStore } from '@/store/mapStore';
import { INITIAL_CAMERA, OHIO_BBOX } from '@/config/map.config';
import { useUIStore } from '@/store/uiStore';

/**
 * Custom floating control cluster (separate from the default Mapbox chrome).
 * - "Fit Ohio" — re-center to the initial state-level view.
 * - "Reset selection" — clears comparison + selection + hover.
 * - "Toggle sidebar" — handy on mobile / split-screen.
 */
export function MapControls({ map }: { map: mapboxgl.Map | null }) {
  const resetView = useMapStore((s) => s.resetView);
  const flyTo = useMapStore((s) => s.flyTo);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <div className="glass absolute right-6 top-6 z-30 flex items-center gap-1.5 rounded-2xl px-2 py-1.5">
      <IconButton
        title="Recenter on Ohio"
        onClick={() => {
          if (!map) return;
          flyTo(OHIO_BBOX, INITIAL_CAMERA.zoom);
        }}
      >
        <Maximize2 className="h-4 w-4" />
      </IconButton>
      <IconButton
        title="Reset selection"
        onClick={() => {
          resetView();
        }}
      >
        <Crosshair className="h-4 w-4" />
      </IconButton>
      <IconButton
        title="North up"
        onClick={() => {
          if (!map) return;
          map.easeTo({ bearing: 0, pitch: 0, duration: 350 });
        }}
      >
        <Compass className="h-4 w-4" />
      </IconButton>
      <div className="mx-1 h-5 w-px bg-surface-border" />
      <IconButton title="Toggle sidebar" onClick={toggleSidebar}>
        <Layers className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
