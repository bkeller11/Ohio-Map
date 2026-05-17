import { useState } from 'react';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';
import { useSearchAutocomplete } from '@/hooks/useSearchAutocomplete';
import { useMapStore } from '@/store/mapStore';
import { useDataStore } from '@/store/dataStore';
import { ZOOM } from '@/config/map.config';
import { featureBBox } from '@/utils/gis';

/**
 * Combined ZIP + county autocomplete search bar. Picking a result selects it
 * in the map store and queues a flyTo to its bounding box.
 */
export function SearchPanel() {
  const { query, setQuery, results } = useSearchAutocomplete();
  const [focused, setFocused] = useState(false);
  const selectZip = useMapStore((s) => s.selectZip);
  const selectCounty = useMapStore((s) => s.selectCounty);
  const flyTo = useMapStore((s) => s.flyTo);
  const countyIndex = useDataStore((s) => s.countyIndex);

  return (
    <section className="space-y-2">
      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
        Search
      </h3>
      <div
        className={clsx(
          'flex items-center gap-2 rounded-xl border bg-surface-raised/60 px-3 py-2 transition-colors',
          focused ? 'border-accent-500/60' : 'border-surface-border',
        )}
      >
        <Search className="h-4 w-4 text-ink-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 150)}
          placeholder="ZIP code or county"
          className="w-full bg-transparent text-sm placeholder:text-ink-subtle focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => setQuery('')}
            className="text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {focused && results.length > 0 && (
        <ul className="glass max-h-72 overflow-y-auto rounded-xl border border-surface-border p-1 odi-scroll">
          {results.map((r, i) => (
            <li key={`${r.kind}:${r.label}:${i}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  const bb = featureBBox(r.feature);
                  if (r.kind === 'zip') {
                    selectZip(r.feature.properties);
                    flyTo(bb, ZOOM.zipClickMaxZoom);
                  } else {
                    const sum = countyIndex.get(r.feature.properties.fips);
                    if (sum) selectCounty(sum);
                    flyTo(bb, ZOOM.countyClickMaxZoom);
                  }
                  setQuery('');
                  setFocused(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-surface-border/50"
              >
                <span>
                  <span className="block text-sm font-medium">{r.label}</span>
                  <span className="block text-[11px] text-ink-subtle">{r.sub}</span>
                </span>
                <span
                  className={clsx(
                    'pill text-[10px]',
                    r.kind === 'zip' ? 'chip-active' : '',
                  )}
                >
                  {r.kind === 'zip' ? 'ZIP' : 'County'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

