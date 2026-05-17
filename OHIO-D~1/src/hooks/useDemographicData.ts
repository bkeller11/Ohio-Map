import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { geoService } from '@/services/geo.service';
import { useDataStore } from '@/store/dataStore';
import { indexCountiesFromZips } from '@/utils/gis';

/**
 * Top-level data hook. Loads counties + ZCTAs in parallel, hydrates the data
 * store, and exposes a `ready` flag for the rest of the app.
 *
 * React Query is the source of truth for the fetch lifecycle; the Zustand
 * store is where derived indexes live so that selectors stay cheap.
 */
export function useDemographicData() {
  const setCounties = useDataStore((s) => s.setCounties);
  const setZctas = useDataStore((s) => s.setZctas);
  const ready = useDataStore((s) => s.ready);

  const counties = useQuery({
    queryKey: ['counties'],
    queryFn: () => geoService.loadCounties(),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const zctas = useQuery({
    queryKey: ['zctas'],
    queryFn: () => geoService.loadZctas(),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  useEffect(() => {
    if (counties.data) setCounties(counties.data);
  }, [counties.data, setCounties]);

  useEffect(() => {
    if (zctas.data) {
      const idx = indexCountiesFromZips(zctas.data);
      setZctas(zctas.data, idx);
    }
  }, [zctas.data, setZctas]);

  return {
    ready,
    loadingCounties: counties.isLoading,
    loadingZctas: zctas.isLoading,
    error: counties.error || zctas.error,
  };
}
