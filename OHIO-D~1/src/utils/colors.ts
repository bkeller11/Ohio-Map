import type { ExpressionSpecification } from 'mapbox-gl';
import type { MetricDefinition } from '@/config/choropleth.config';
import { METRICS } from '@/config/choropleth.config';
import type { ChoroplethMetric } from '@/types';

/**
 * Parse "#rrggbb" into [r, g, b].
 */
function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace('#', '');
  const bigint = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Linearly interpolate a color across a fixed 5-stop ramp.
 *
 * @param value   Value in metric domain.
 * @param metric  Metric definition (provides domain + ramp).
 * @returns       "#rrggbb" string.
 */
export function colorForValue(value: number, metric: MetricDefinition): string {
  if (!Number.isFinite(value)) return 'transparent';
  const { domain, ramp } = metric;
  if (value <= domain[0]) return ramp[0];
  for (let i = 0; i < domain.length - 1; i++) {
    const a = domain[i];
    const b = domain[i + 1];
    if (value <= b) {
      const t = (value - a) / (b - a || 1);
      const [r1, g1, b1] = hexToRgb(ramp[i]);
      const [r2, g2, b2] = hexToRgb(ramp[i + 1]);
      return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
    }
  }
  return ramp[ramp.length - 1];
}

/**
 * Build a Mapbox `interpolate` paint expression for a given metric.
 *
 * Using `interpolate` (not `step`) gives smooth gradients on the map and lets
 * the GPU recolor in a single frame when we swap metrics.
 */
export function buildChoroplethPaint(metric: ChoroplethMetric): ExpressionSpecification {
  const def = METRICS[metric];
  // `coalesce` keeps polygons with missing data from collapsing the
  // interpolation expression — they pick up the fallback color instead.
  return [
    'interpolate',
    ['linear'],
    ['coalesce', ['to-number', ['get', metric]], def.domain[0]],
    def.domain[0],
    def.ramp[0],
    def.domain[1],
    def.ramp[1],
    def.domain[2],
    def.ramp[2],
    def.domain[3],
    def.ramp[3],
    def.domain[4],
    def.ramp[4],
  ] as ExpressionSpecification;
}

/** Produce a CSS linear-gradient string mirroring a metric ramp (for legends). */
export function gradientCss(metric: MetricDefinition): string {
  return `linear-gradient(to right, ${metric.ramp.join(', ')})`;
}
