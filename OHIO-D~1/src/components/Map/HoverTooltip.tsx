import { memo, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMapStore } from '@/store/mapStore';
import { METRICS } from '@/config/choropleth.config';
import { formatMetricValue, fmt } from '@/utils/format';
import { placeTooltip } from '@/utils/tooltipPosition';
import { MiniBar } from '@/components/UI/MiniBar';
import type { ZipDemographics } from '@/types';

/**
 * Cursor-following tooltip for the ZIP layer.
 *
 * Renders at the document root with absolute positioning. Uses
 * `useLayoutEffect` to measure its own size after content updates, then runs
 * the placement helper to avoid viewport overflow.
 */
function HoverTooltipImpl() {
  const zip = useMapStore((s) => s.hover.zip);
  const pointer = useMapStore((s) => s.hover.pointer);
  const metric = useMapStore((s) => s.metric);

  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ left: -9999, top: -9999, flippedX: false, flippedY: false });

  useLayoutEffect(() => {
    if (!zip || !pointer || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPlace(
      placeTooltip(
        pointer.x,
        pointer.y,
        rect.width,
        rect.height,
        window.innerWidth,
        window.innerHeight,
      ),
    );
  }, [zip, pointer]);

  return (
    <AnimatePresence>
      {zip && pointer && (
        <motion.div
          key="tooltip"
          ref={ref}
          initial={{ opacity: 0, scale: 0.97, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 2 }}
          transition={{ type: 'spring', stiffness: 340, damping: 28, mass: 0.6 }}
          style={{
            position: 'fixed',
            left: place.left,
            top: place.top,
            pointerEvents: 'none',
            zIndex: 60,
            width: 320,
          }}
          className="glass-deep rounded-2xl p-4 text-sm text-ink"
        >
          <TooltipBody zip={zip} activeMetric={metric} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function TooltipBody({
  zip,
  activeMetric,
}: {
  zip: ZipDemographics;
  activeMetric: keyof typeof METRICS;
}) {
  const metric = METRICS[activeMetric];
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="font-mono text-base font-semibold tracking-tight">
            ZIP {zip.zip}
          </div>
          <div className="text-xs text-ink-muted">
            {zip.countyName ? `${zip.countyName} County` : 'Ohio'}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-ink-subtle">
            {metric.short}
          </div>
          <div className="text-base font-semibold tabular-nums">
            {formatMetricValue(zip[activeMetric] as number, metric)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        <Stat label="Population" value={fmt.count(zip.population, true)} />
        <Stat label="Density" value={fmt.density(zip.populationDensity)} />
        <Stat label="Median age" value={fmt.years(zip.medianAge)} />
        <Stat label="Median income" value={fmt.usd(zip.medianIncome, true)} />
        <Stat label="Average income" value={fmt.usd(zip.avgIncome, true)} />
        <Stat label="Land area" value={`${zip.landAreaSqMi.toFixed(1)} mi²`} />
      </div>

      <div className="space-y-1.5 pt-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
          Race &amp; ethnicity
        </div>
        <MiniBar label="White" value={zip.pctWhite} color="#1d4ed8" />
        <MiniBar label="Black" value={zip.pctBlack} color="#b45309" />
        <MiniBar label="Hispanic" value={zip.pctHispanic} color="#be123c" />
        <MiniBar label="Asian" value={zip.pctAsian} color="#047857" />
        {zip.pctMultiracial > 1 && (
          <MiniBar label="Multiracial" value={zip.pctMultiracial} color="#a21caf" />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

export const HoverTooltip = memo(HoverTooltipImpl);
