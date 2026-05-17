import clsx from 'clsx';
import { motion } from 'framer-motion';
import { METRIC_LIST } from '@/config/choropleth.config';
import { useMapStore } from '@/store/mapStore';
import { gradientCss } from '@/utils/colors';

export function ChoroplethSelector() {
  const metric = useMapStore((s) => s.metric);
  const setMetric = useMapStore((s) => s.setMetric);

  return (
    <section className="space-y-3">
      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
        Choropleth metric
      </h3>
      <div className="grid grid-cols-2 gap-2">
        {METRIC_LIST.map((m) => {
          const active = m.id === metric;
          return (
            <motion.button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              whileTap={{ scale: 0.97 }}
              className={clsx(
                'group relative flex flex-col items-start gap-1.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors',
                active
                  ? 'border-accent-500/60 bg-accent-500/10'
                  : 'border-surface-border bg-surface-raised/40 hover:bg-surface-border/40',
              )}
            >
              <span className="text-[11px] font-medium text-ink">{m.short}</span>
              <span
                aria-hidden
                className="h-1.5 w-full rounded-full"
                style={{ backgroundImage: gradientCss(m) }}
              />
              {active && (
                <motion.span
                  layoutId="metric-pill"
                  className="absolute inset-0 -z-10 rounded-xl border-2 border-accent-500/50"
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
