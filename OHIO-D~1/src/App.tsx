import { lazy, Suspense, useEffect } from 'react';
import { useDemographicData } from '@/hooks/useDemographicData';
import { useUIStore } from '@/store/uiStore';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import { ComparisonPanel } from '@/components/Sidebar/ComparisonPanel';

// MapContainer is heavy (Mapbox GL is ~800 KB gzipped). Lazy-load it so the
// shell + sidebar can paint immediately and the user perceives a fast app.
const MapContainer = lazy(() => import('@/components/Map/MapContainer'));

export default function App() {
  const theme = useUIStore((s) => s.theme);
  const { loadingCounties, loadingZctas, error } = useDemographicData();

  // Theme drives a class on <html> so CSS variables resolve correctly.
  useEffect(() => {
    const cls = document.documentElement.classList;
    cls.toggle('dark', theme === 'dark');
    cls.toggle('light', theme === 'light');
  }, [theme]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-surface-base">
      <Suspense fallback={<MapSkeleton />}>
        <MapContainer />
      </Suspense>
      <Sidebar />
      <ComparisonPanel />

      {(loadingCounties || loadingZctas) && <LoadingBanner />}
      {error && (
        <div className="glass-deep absolute bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-xs text-rose-500">
          Failed to load demographic data. Make sure `npm run data:all` has been run.
        </div>
      )}
    </div>
  );
}

function MapSkeleton() {
  return (
    <div className="absolute inset-0 bg-surface-base">
      <div className="h-full w-full animate-pulse bg-gradient-to-br from-surface-base to-surface-raised" />
    </div>
  );
}

function LoadingBanner() {
  return (
    <div className="pointer-events-none absolute right-6 top-20 z-30 select-none">
      <div className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-ink-muted">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent-500" />
        Loading boundaries &amp; demographics…
      </div>
    </div>
  );
}
