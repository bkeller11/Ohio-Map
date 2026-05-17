import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { ChoroplethMetric, BBox } from '@/types';
import type { ZipDemographics, CountyDemographics } from '@/types';

interface HoverState {
  zip: ZipDemographics | null;
  county: CountyDemographics | null;
  /** Last known cursor position, in viewport (page) coordinates. */
  pointer: { x: number; y: number } | null;
}

interface MapState {
  metric: ChoroplethMetric;
  opacity: number;
  layers: {
    counties: boolean;
    zctas: boolean;
    choropleth: boolean;
    heatmap: boolean;
  };
  hover: HoverState;
  selectedZip: ZipDemographics | null;
  selectedCounty: CountyDemographics | null;
  /** ZIPs pinned for comparison mode (up to 4). */
  comparison: ZipDemographics[];
  /** Last computed bbox (for `fitBounds` jumps from the sidebar). */
  pendingFlyTo: { bbox: BBox; maxZoom?: number } | null;

  setMetric(metric: ChoroplethMetric): void;
  setOpacity(value: number): void;
  toggleLayer(key: keyof MapState['layers']): void;
  setLayer(key: keyof MapState['layers'], value: boolean): void;
  setHoverZip(zip: ZipDemographics | null, pointer?: { x: number; y: number }): void;
  setHoverCounty(county: CountyDemographics | null): void;
  setPointer(p: { x: number; y: number } | null): void;
  selectZip(zip: ZipDemographics | null): void;
  selectCounty(county: CountyDemographics | null): void;
  addToComparison(zip: ZipDemographics): void;
  removeFromComparison(zip: string): void;
  clearComparison(): void;
  flyTo(bbox: BBox, maxZoom?: number): void;
  consumeFlyTo(): { bbox: BBox; maxZoom?: number } | null;
  resetView(): void;
}

export const useMapStore = create<MapState>()(
  subscribeWithSelector((set, get) => ({
    metric: 'medianIncome',
    opacity: 0.78,
    layers: {
      counties: true,
      zctas: true,
      choropleth: true,
      heatmap: false,
    },
    hover: { zip: null, county: null, pointer: null },
    selectedZip: null,
    selectedCounty: null,
    comparison: [],
    pendingFlyTo: null,

    setMetric: (metric) => set({ metric }),
    setOpacity: (opacity) => set({ opacity }),
    toggleLayer: (key) =>
      set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),
    setLayer: (key, value) =>
      set((s) => ({ layers: { ...s.layers, [key]: value } })),

    setHoverZip: (zip, pointer) =>
      set((s) => ({
        hover: {
          zip,
          county: s.hover.county,
          pointer: pointer ?? s.hover.pointer,
        },
      })),
    setHoverCounty: (county) =>
      set((s) => ({ hover: { ...s.hover, county } })),
    setPointer: (pointer) => set((s) => ({ hover: { ...s.hover, pointer } })),

    selectZip: (zip) => set({ selectedZip: zip }),
    selectCounty: (county) => set({ selectedCounty: county }),

    addToComparison: (zip) =>
      set((s) => {
        if (s.comparison.find((z) => z.zip === zip.zip)) return s;
        if (s.comparison.length >= 4) return s;
        return { comparison: [...s.comparison, zip] };
      }),
    removeFromComparison: (zip) =>
      set((s) => ({ comparison: s.comparison.filter((z) => z.zip !== zip) })),
    clearComparison: () => set({ comparison: [] }),

    flyTo: (bbox, maxZoom) => set({ pendingFlyTo: { bbox, maxZoom } }),
    consumeFlyTo: () => {
      const v = get().pendingFlyTo;
      if (v) set({ pendingFlyTo: null });
      return v;
    },

    resetView: () =>
      set({
        selectedZip: null,
        selectedCounty: null,
        comparison: [],
        hover: { zip: null, county: null, pointer: null },
      }),
  })),
);
