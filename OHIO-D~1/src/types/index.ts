export * from './demographics';
export * from './geo';

export interface SavedView {
  id: string;
  name: string;
  createdAt: number;
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  metric: import('./demographics').ChoroplethMetric;
  layers: {
    counties: boolean;
    zctas: boolean;
    choropleth: boolean;
    heatmap: boolean;
  };
}

export type ThemeMode = 'light' | 'dark';
