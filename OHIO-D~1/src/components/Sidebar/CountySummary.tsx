import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMapStore } from '@/store/mapStore';
import { useDataStore } from '@/store/dataStore';
import { fmt } from '@/utils/format';

/** Shows county-level rollups for the currently selected (or hovered) county. */
export function CountySummary() {
  const selected = useMapStore((s) => s.selectedCounty);
  const hovered = useMapStore((s) => s.hover.county);
  const zctas = useDataStore((s) => s.zctas);
  const active = selected ?? hovered;

  // Top 3 ZIPs by population in the active county — useful drill-down hint.
  const topZips = useMemo(() => {
    if (!active || !zctas) return [];
    return zctas.features
      .filter((f) => f.properties.countyFips === active.fips)
      .map((f) => f.properties)
      .sort((a, b) => b.population - a.population)
      .slice(0, 3);
  }, [active, zctas]);

  return (
    <AnimatePresence mode="popLayout">
      {active && (
        <motion.section
          key={active.fips}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.22 }}
          className="space-y-3 rounded-2xl border border-surface-border bg-surface-raised/40 p-4"
        >
          <header>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
              {selected ? 'Selected county' : 'Hovered county'}
            </div>
            <h2 className="text-xl font-semibold leading-tight">{active.name}</h2>
            <div className="text-xs text-ink-muted">FIPS {active.fips}</div>
          </header>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Stat label="Population" value={fmt.count(active.population)} />
            <Stat label="ZIPs" value={fmt.count(active.zipCount)} />
            <Stat label="Median age" value={fmt.years(active.medianAge)} />
            <Stat label="Median income" value={fmt.usd(active.medianIncome, true)} />
          </div>
          {topZips.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Top ZIPs by population
              </h3>
              <ul className="space-y-1">
                {topZips.map((z) => (
                  <li
                    key={z.zip}
                    className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/60 px-2.5 py-1.5"
                  >
                    <span className="font-mono text-sm">{z.zip}</span>
                    <span className="text-xs text-ink-muted">
                      {fmt.count(z.population, true)} · {fmt.usd(z.medianIncome, true)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface-raised/60 px-3 py-2">
      <div className="text-[10px] text-ink-subtle">{label}</div>
      <div className="font-mono text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}
