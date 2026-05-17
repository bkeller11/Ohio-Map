import { X, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMapStore } from '@/store/mapStore';
import { fmt } from '@/utils/format';
import { useUIStore } from '@/store/uiStore';
import { downloadCsv, zipsToCsv } from '@/utils/csv';
import { MiniBar } from '@/components/UI/MiniBar';

/** Slide-up panel that compares up to 4 pinned ZIPs side by side. */
export function ComparisonPanel() {
  const open = useUIStore((s) => s.comparisonOpen);
  const close = () => useUIStore.getState().setComparisonOpen(false);
  const comparison = useMapStore((s) => s.comparison);
  const remove = useMapStore((s) => s.removeFromComparison);
  const clear = useMapStore((s) => s.clearComparison);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="compare"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="glass-deep pointer-events-auto fixed bottom-4 left-1/2 z-40 w-[min(960px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl p-4"
        >
          <header className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">ZIP comparison</h3>
              <p className="text-[11px] text-ink-subtle">
                Pin up to four ZIP codes to compare metrics side by side.
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => downloadCsv('comparison.csv', zipsToCsv(comparison))}
                disabled={comparison.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-raised/70 px-2.5 py-1.5 text-xs text-ink hover:bg-surface-border/40 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={clear}
                className="rounded-lg border border-surface-border bg-surface-raised/70 px-2.5 py-1.5 text-xs text-ink-muted hover:bg-surface-border/40"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={close}
                className="rounded-lg border border-surface-border bg-surface-raised/70 p-1.5 text-ink-muted hover:bg-surface-border/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {comparison.length === 0 ? (
            <p className="rounded-xl border border-dashed border-surface-border px-4 py-6 text-center text-xs text-ink-subtle">
              Use the "+" button on a selected ZIP to add it here.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {comparison.map((z) => (
                <article
                  key={z.zip}
                  className="rounded-xl border border-surface-border bg-surface-raised/60 p-3"
                >
                  <header className="mb-2 flex items-start justify-between">
                    <div>
                      <div className="font-mono text-sm font-semibold">{z.zip}</div>
                      <div className="text-[10px] text-ink-subtle">{z.countyName}</div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove"
                      onClick={() => remove(z.zip)}
                      className="text-ink-muted hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </header>
                  <dl className="space-y-1 text-xs">
                    <Row label="Pop." value={fmt.count(z.population, true)} />
                    <Row label="Density" value={fmt.density(z.populationDensity)} />
                    <Row label="Med. age" value={fmt.years(z.medianAge)} />
                    <Row label="Med. inc." value={fmt.usd(z.medianIncome, true)} />
                    <Row label="Avg. inc." value={fmt.usd(z.avgIncome, true)} />
                  </dl>
                  <div className="mt-2 space-y-1">
                    <MiniBar label="White" value={z.pctWhite} color="#1d4ed8" />
                    <MiniBar label="Black" value={z.pctBlack} color="#b45309" />
                    <MiniBar label="Hispanic" value={z.pctHispanic} color="#be123c" />
                    <MiniBar label="Asian" value={z.pctAsian} color="#047857" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}
