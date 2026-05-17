import { motion } from 'framer-motion';
import clsx from 'clsx';

interface Props {
  label: string;
  value: number;
  color: string;
  /** Max for the visual bar — defaults to 100 (percentage). */
  max?: number;
  className?: string;
}

/** Tiny horizontal bar used inside tooltips and the comparison panel. */
export function MiniBar({ label, value, color, max = 100, className }: Props) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={clsx('grid grid-cols-[80px_1fr_40px] items-center gap-2', className)}>
      <span className="truncate text-[11px] text-ink-muted">{label}</span>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-surface-border/70">
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: color }}
        />
      </div>
      <span className="text-right font-mono text-[11px] tabular-nums text-ink">
        {value.toFixed(1)}%
      </span>
    </div>
  );
}
