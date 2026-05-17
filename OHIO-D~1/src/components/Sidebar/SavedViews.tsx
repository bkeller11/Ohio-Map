import { Bookmark, Trash2 } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useMapStore } from '@/store/mapStore';
import { fmt } from '@/utils/format';

/** Saved viewpoints (camera + metric + layers). Persisted via uiStore. */
export function SavedViews() {
  const saved = useUIStore((s) => s.savedViews);
  const remove = useUIStore((s) => s.deleteView);
  const saveView = useUIStore((s) => s.saveView);
  const flyTo = useMapStore((s) => s.flyTo);
  const setMetric = useMapStore((s) => s.setMetric);
  const setLayer = useMapStore((s) => s.setLayer);
  const metric = useMapStore((s) => s.metric);
  const layers = useMapStore((s) => s.layers);

  const onSave = () => {
    const view = {
      id: crypto.randomUUID(),
      name: `View ${fmt.count(saved.length + 1)}`,
      createdAt: Date.now(),
      center: [0, 0] as [number, number],
      zoom: 0,
      bearing: 0,
      pitch: 0,
      metric,
      layers,
    };
    saveView(view);
  };

  return (
    <section className="space-y-2">
      <header className="flex items-center justify-between">
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
          Saved views
        </h3>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface-raised/70 px-2 py-1 text-[11px] hover:bg-surface-border/40"
        >
          <Bookmark className="h-3 w-3" /> Save current
        </button>
      </header>
      {saved.length === 0 ? (
        <p className="rounded-xl border border-dashed border-surface-border px-3 py-3 text-center text-[11px] text-ink-subtle">
          Save a view to revisit it later.
        </p>
      ) : (
        <ul className="space-y-1">
          {saved.map((v) => (
            <li
              key={v.id}
              className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/60 px-2.5 py-1.5"
            >
              <button
                type="button"
                onClick={() => {
                  setMetric(v.metric);
                  (Object.keys(v.layers) as Array<keyof typeof v.layers>).forEach((k) =>
                    setLayer(k, v.layers[k]),
                  );
                  // No exact bbox stored — fly to a rough +/- 1° box around center.
                  flyTo(
                    [v.center[0] - 1, v.center[1] - 0.8, v.center[0] + 1, v.center[1] + 0.8],
                    v.zoom || 10,
                  );
                }}
                className="text-left"
              >
                <div className="text-xs font-medium">{v.name}</div>
                <div className="text-[10px] text-ink-subtle">{v.metric}</div>
              </button>
              <button
                type="button"
                aria-label="Delete view"
                onClick={() => remove(v.id)}
                className="text-ink-muted hover:text-ink"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
