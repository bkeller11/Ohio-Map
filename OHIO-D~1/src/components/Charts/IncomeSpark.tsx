import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { fmt } from '@/utils/format';

interface Series {
  year: number;
  value: number | null;
}

interface Props {
  data: Series[];
  /** Stroke color override (defaults to accent). */
  color?: string;
  height?: number;
}

/**
 * Compact SVG sparkline for a time series.
 * Drawn entirely with SVG primitives — no chart library dependency.
 */
function IncomeSparkImpl({ data, color = '#2563eb', height = 56 }: Props) {
  const { d, last, min, max } = useMemo(() => {
    const clean = data.filter((p): p is { year: number; value: number } => p.value !== null);
    if (clean.length < 2) return { d: '', last: null, min: 0, max: 0 };
    const min = Math.min(...clean.map((p) => p.value));
    const max = Math.max(...clean.map((p) => p.value));
    const w = 200;
    const h = height;
    const span = max - min || 1;
    const stepX = w / (clean.length - 1);
    const path = clean
      .map((p, i) => {
        const x = i * stepX;
        const y = h - ((p.value - min) / span) * (h - 6) - 3;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
    return { d: path, last: clean[clean.length - 1], min, max };
  }, [data, height]);

  if (!d) {
    return (
      <div className="text-xs text-ink-subtle">Loading historical series…</div>
    );
  }

  return (
    <div>
      <svg viewBox={`0 0 200 ${height}`} className="w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sparkGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          d={d}
          stroke={color}
          strokeWidth={1.75}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d={`${d} L 200 ${height} L 0 ${height} Z`} fill="url(#sparkGrad)" />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] tabular-nums text-ink-muted">
        <span>{fmt.usd(min, true)}</span>
        <span>{last ? `${last.year}: ${fmt.usd(last.value, true)}` : ''}</span>
        <span>{fmt.usd(max, true)}</span>
      </div>
    </div>
  );
}

export const IncomeSpark = memo(IncomeSparkImpl);
