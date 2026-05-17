import { useQuery } from '@tanstack/react-query';
import { Download, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMapStore } from '@/store/mapStore';
import { fmt } from '@/utils/format';
import { DemographicBars } from '@/components/Charts/DemographicBars';
import { IncomeSpark } from '@/components/Charts/IncomeSpark';
import { fetchMedianIncomeSeries } from '@/services/census.api';
import { zipsToCsv, downloadCsv } from '@/utils/csv';

/** Sidebar panel showing detailed metrics + actions for the selected ZIP. */
export function ZipInsights() {
  const zip = useMapStore((s) => s.selectedZip);
  const addToComparison = useMapStore((s) => s.addToComparison);
  const selectZip = useMapStore((s) => s.selectZip);
  const comparison = useMapStore((s) => s.comparison);

  // Lazy-load historical income series from the live Census API for the
  // currently selected ZCTA only. React Query gives us caching for free.
  const series = useQuery({
    queryKey: ['acs:income-series', zip?.zip],
    queryFn: () => (zip ? fetchMedianIncomeSeries(zip.zip) : Promise.resolve([])),
    enabled: Boolean(zip),
    staleTime: 1000 * 60 * 60,
  });

  return (
    <AnimatePresence mode="popLayout">
      {zip ? (
        <motion.section
          key={zip.zip}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.22 }}
          className="space-y-3 rounded-2xl border border-surface-border bg-surface-raised/40 p-4"
        >
          <header className="flex items-start justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Selected ZIP
              </div>
              <h2 className="font-mono text-xl font-semibold leading-tight">{zip.zip}</h2>
              <div className="text-xs text-ink-muted">
                {zip.countyName ? `${zip.countyName} County` : 'Ohio'}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Add to comparison"
                onClick={() => addToComparison(zip)}
                disabled={comparison.some((z) => z.zip === zip.zip) || comparison.length >= 4}
                className="rounded-lg border border-surface-border bg-surface-raised/70 p-1.5 text-ink-muted transition-colors hover:bg-surface-border/40 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Export CSV"
                onClick={() => downloadCsv(`zip-${zip.zip}.csv`, zipsToCsv([zip]))}
                className="rounded-lg border border-surface-border bg-surface-raised/70 p-1.5 text-ink-muted transition-colors hover:bg-surface-border/40"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Clear selection"
                onClick={() => selectZip(null)}
                className="rounded-lg border border-surface-border bg-surface-raised/70 p-1.5 text-ink-muted transition-colors hover:bg-surface-border/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-2.5 text-sm">
            <Stat label="Population" value={fmt.count(zip.population)} />
            <Stat label="Density" value={fmt.density(zip.populationDensity)} />
            <Stat label="Median age" value={fmt.years(zip.medianAge)} />
            <Stat label="Land area" value={`${zip.landAreaSqMi.toFixed(1)} mi²`} />
            <Stat label="Median income" value={fmt.usd(zip.medianIncome)} />
            <Stat label="Average income" value={fmt.usd(zip.avgIncome)} />
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Median income — last 5 years (ACS)
              </h3>
            </div>
            <IncomeSpark data={series.data ?? []} />
          </div>

          <div>
            <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
              Race &amp; ethnicity
            </h3>
            <DemographicBars zip={zip} />
          </div>
        </motion.section>
      ) : (
        <motion.div
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="rounded-2xl border border-dashed border-surface-border bg-surface-raised/30 px-4 py-6 text-center text-xs text-ink-subtle"
        >
          Hover or click a ZIP polygon to view detailed demographics.
        </motion.div>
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
