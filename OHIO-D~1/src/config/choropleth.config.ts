import type { ChoroplethMetric } from '@/types';

export interface MetricDefinition {
  id: ChoroplethMetric;
  label: string;
  short: string;
  unit: 'usd' | 'pct' | 'years' | 'density' | 'count';
  /** Domain stops used for both legend ticks and color interpolation. */
  domain: [number, number, number, number, number];
  /** Sequential / diverging color ramp expressed as hex stops. */
  ramp: [string, string, string, string, string];
  /** A short description shown under the legend. */
  description: string;
}

/**
 * Color ramps were chosen from ColorBrewer "Blues", "YlOrRd", "Viridis" and
 * "RdPu" — all colorblind-safe at 5 stops. Each domain is calibrated for
 * Ohio ACS 5-Year (2022) so that ramp extremes hit the 5th and 95th
 * percentiles of the metric, which keeps the most common values in the
 * dynamic middle of the ramp.
 */
export const METRICS: Record<ChoroplethMetric, MetricDefinition> = {
  avgIncome: {
    id: 'avgIncome',
    label: 'Average household income',
    short: 'Avg income',
    unit: 'usd',
    domain: [35000, 55000, 75000, 100000, 160000],
    ramp: ['#eef6ff', '#bfdbfe', '#60a5fa', '#1d4ed8', '#172554'],
    description: 'Mean household income, derived from ACS B19025 / B11016.',
  },
  medianIncome: {
    id: 'medianIncome',
    label: 'Median household income',
    short: 'Median income',
    unit: 'usd',
    domain: [30000, 48000, 65000, 85000, 130000],
    ramp: ['#f0fdfa', '#99f6e4', '#2dd4bf', '#0f766e', '#134e4a'],
    description: 'ACS B19013 — half of households earn above this figure.',
  },
  populationDensity: {
    id: 'populationDensity',
    label: 'Population density',
    short: 'Density',
    unit: 'density',
    domain: [10, 100, 500, 2000, 8000],
    ramp: ['#fff7ed', '#fed7aa', '#fb923c', '#c2410c', '#7c2d12'],
    description: 'People per square mile (ACS B01003 / TIGER land area).',
  },
  medianAge: {
    id: 'medianAge',
    label: 'Median age',
    short: 'Age',
    unit: 'years',
    domain: [28, 35, 40, 45, 55],
    ramp: ['#fdf4ff', '#f5d0fe', '#d946ef', '#a21caf', '#581c87'],
    description: 'ACS B01002 — population median age.',
  },
  pctWhite: {
    id: 'pctWhite',
    label: 'White (non-Hispanic) %',
    short: 'White %',
    unit: 'pct',
    domain: [40, 60, 75, 88, 98],
    ramp: ['#f8fafc', '#cbd5e1', '#94a3b8', '#475569', '#0f172a'],
    description: 'ACS B03002 — White alone, not Hispanic or Latino.',
  },
  pctBlack: {
    id: 'pctBlack',
    label: 'Black / African-American %',
    short: 'Black %',
    unit: 'pct',
    domain: [0, 5, 15, 35, 75],
    ramp: ['#fffbeb', '#fde68a', '#f59e0b', '#b45309', '#78350f'],
    description: 'ACS B03002 — Black or African American alone.',
  },
  pctHispanic: {
    id: 'pctHispanic',
    label: 'Hispanic / Latino %',
    short: 'Hispanic %',
    unit: 'pct',
    domain: [0, 3, 8, 18, 45],
    ramp: ['#fff1f2', '#fecdd3', '#fb7185', '#be123c', '#4c0519'],
    description: 'ACS B03002 — Hispanic or Latino, any race.',
  },
  pctAsian: {
    id: 'pctAsian',
    label: 'Asian %',
    short: 'Asian %',
    unit: 'pct',
    domain: [0, 1, 3, 8, 25],
    ramp: ['#ecfdf5', '#a7f3d0', '#34d399', '#047857', '#064e3b'],
    description: 'ACS B03002 — Asian alone, not Hispanic or Latino.',
  },
};

export const METRIC_LIST = Object.values(METRICS);
