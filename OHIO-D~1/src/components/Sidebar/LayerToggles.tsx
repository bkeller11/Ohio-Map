import { Layers, MapPin, PaintBucket, Activity } from 'lucide-react';
import clsx from 'clsx';
import { useMapStore } from '@/store/mapStore';

const ROWS: Array<{
  key: 'counties' | 'zctas' | 'choropleth' | 'heatmap';
  label: string;
  hint: string;
  icon: typeof Layers;
}> = [
  { key: 'counties', label: 'Counties', hint: 'Boundary lines & labels', icon: Layers },
  { key: 'zctas', label: 'ZIP code tabulation areas', hint: 'Visible from zoom 8', icon: MapPin },
  { key: 'choropleth', label: 'Choropleth fill', hint: 'Active metric coloring', icon: PaintBucket },
  { key: 'heatmap', label: 'Population heatmap', hint: 'Density gradient overlay', icon: Activity },
];

export function LayerToggles() {
  const layers = useMapStore((s) => s.layers);
  const toggle = useMapStore((s) => s.toggleLayer);
  const opacity = useMapStore((s) => s.opacity);
  const setOpacity = useMapStore((s) => s.setOpacity);

  return (
    <section className="space-y-3">
      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
        Layers
      </h3>
      <ul className="space-y-1.5">
        {ROWS.map(({ key, label, hint, icon: Icon }) => (
          <li
            key={key}
            className={clsx(
              'group flex cursor-pointer items-center gap-3 rounded-xl border border-transparent px-3 py-2 transition-colors',
              layers[key]
                ? 'bg-accent-500/10 ring-1 ring-accent-500/25'
                : 'hover:bg-surface-border/40',
            )}
            onClick={() => toggle(key)}
          >
            <span
              className={clsx(
                'flex h-8 w-8 items-center justify-center rounded-lg',
                layers[key]
                  ? 'bg-accent-500 text-white'
                  : 'bg-surface-border/60 text-ink-muted',
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{label}</div>
              <div className="text-[11px] text-ink-subtle">{hint}</div>
            </div>
            <span
              role="switch"
              aria-checked={layers[key]}
              className={clsx(
                'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors',
                layers[key] ? 'bg-accent-500' : 'bg-surface-border',
              )}
            >
              <span
                className={clsx(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
                  layers[key] ? 'translate-x-4' : 'translate-x-0.5',
                )}
              />
            </span>
          </li>
        ))}
      </ul>

      <label className="block px-1 pt-1">
        <div className="mb-1 flex items-center justify-between text-xs text-ink-muted">
          <span>Choropleth opacity</span>
          <span className="font-mono tabular-nums">
            {Math.round(opacity * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0.25}
          max={1}
          step={0.01}
          value={opacity}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="w-full accent-accent-500"
          aria-label="Choropleth opacity"
        />
      </label>
    </section>
  );
}
