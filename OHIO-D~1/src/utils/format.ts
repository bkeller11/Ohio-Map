import type { MetricDefinition } from '@/config/choropleth.config';

const usd0 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const compactUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const num0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const compactNum = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const fmt = {
  usd(value: number, compact = false): string {
    if (!Number.isFinite(value)) return '—';
    return compact ? compactUsd.format(value) : usd0.format(value);
  },
  pct(value: number, fractionDigits = 1): string {
    if (!Number.isFinite(value)) return '—';
    return `${value.toFixed(fractionDigits)}%`;
  },
  count(value: number, compact = false): string {
    if (!Number.isFinite(value)) return '—';
    return compact ? compactNum.format(value) : num0.format(value);
  },
  density(value: number): string {
    if (!Number.isFinite(value)) return '—';
    return `${num0.format(value)} /mi²`;
  },
  years(value: number): string {
    if (!Number.isFinite(value)) return '—';
    return `${num1.format(value)} yrs`;
  },
};

/** Formatter chosen by metric unit. */
export function formatMetricValue(value: number, metric: MetricDefinition): string {
  switch (metric.unit) {
    case 'usd':
      return fmt.usd(value, value >= 1000000);
    case 'pct':
      return fmt.pct(value);
    case 'years':
      return fmt.years(value);
    case 'density':
      return fmt.density(value);
    case 'count':
      return fmt.count(value);
  }
}

/** Compact version used inside legend ticks. */
export function formatMetricTick(value: number, metric: MetricDefinition): string {
  switch (metric.unit) {
    case 'usd':
      return compactUsd.format(value);
    case 'pct':
      return `${value}%`;
    case 'years':
      return `${value}y`;
    case 'density':
      return compactNum.format(value);
    case 'count':
      return compactNum.format(value);
  }
}
