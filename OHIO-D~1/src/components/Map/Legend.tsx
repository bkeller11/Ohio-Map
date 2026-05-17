import { motion } from 'framer-motion';
import { METRICS } from '@/config/choropleth.config';
import { useMapStore } from '@/store/mapStore';
import { formatMetricTick } from '@/utils/format';
import { gradientCss } from '@/utils/colors';

/**
 * Floating choropleth legend.
 *
 * Positioned bottom-left, glass-styled. Ticks are derived from the metric's
 * five-stop domain so the legend visually matches the on-map gradient.
 */
export function Legend() {
  const metric = useMapStore((s) => s.metric);
  const choroplethOn = useMapStore((s) => s.layers.choropleth);
  if (!choroplethOn) return null;

  const def = METRICS[metric];

  return (
    <motion.div
      key={metric}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.22 }}
      className="glass absolute bottom-6 left-6 z-30 w-72 rounded-2xl p-4"
    >
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
            Choropleth
          </div>
          <div className="text-sm font-semibold leading-tight">{def.label}</div>
        </div>
      </div>

      <div
        aria-hidden
        className="h-2.5 w-full rounded-full"
        style={{ backgroundImage: gradientCss(def) }}
      />
      <div className="mt-1 flex justify-between font-mono text-[10px] tabular-nums text-ink-muted">
        {def.domain.map((v) => (
          <span key={v}>{formatMetricTick(v, def)}</span>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-ink-subtle">{def.description}</p>
    </motion.div>
  );
}
