import { create } from 'zustand';
import type {
  CountyFeatureCollection,
  ZipFeatureCollection,
  CountyDemographics,
} from '@/types';

interface DataState {
  counties: CountyFeatureCollection | null;
  zctas: ZipFeatureCollection | null;
  /** Pre-computed county summary index, keyed by FIPS. */
  countyIndex: Map<string, CountyDemographics>;
  /** Reverse index from ZIP -> county FIPS, used by search and selection. */
  zipToCountyFips: Map<string, string>;
  ready: boolean;

  setCounties(fc: CountyFeatureCollection): void;
  setZctas(
    fc: ZipFeatureCollection,
    countyIndex: Map<string, CountyDemographics>,
  ): void;
  reset(): void;
}

export const useDataStore = create<DataState>((set) => ({
  counties: null,
  zctas: null,
  countyIndex: new Map(),
  zipToCountyFips: new Map(),
  ready: false,

  setCounties: (counties) => set({ counties }),
  setZctas: (zctas, countyIndex) => {
    const zipToCountyFips = new Map<string, string>();
    for (const f of zctas.features) {
      zipToCountyFips.set(f.properties.zip, f.properties.countyFips);
    }
    set({ zctas, countyIndex, zipToCountyFips, ready: true });
  },
  reset: () =>
    set({
      counties: null,
      zctas: null,
      countyIndex: new Map(),
      zipToCountyFips: new Map(),
      ready: false,
    }),
}));
