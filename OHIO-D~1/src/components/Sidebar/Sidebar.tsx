import { AnimatePresence, motion } from 'framer-motion';
import { Menu, BarChart3, ChevronLeft } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { IconButton } from '@/components/UI/IconButton';
import { ThemeToggle } from '@/components/UI/ThemeToggle';
import { LayerToggles } from './LayerToggles';
import { ChoroplethSelector } from './ChoroplethSelector';
import { SearchPanel } from './SearchPanel';
import { ZipInsights } from './ZipInsights';
import { CountySummary } from './CountySummary';
import { SavedViews } from './SavedViews';
import { useMapStore } from '@/store/mapStore';

/**
 * Premium analytics sidebar. Slides off-screen on narrow viewports; toggle is
 * persisted across sessions via the `uiStore` persist middleware.
 */
export function Sidebar() {
  const open = useUIStore((s) => s.sidebarOpen);
  const toggle = useUIStore((s) => s.toggleSidebar);
  const setComparisonOpen = useUIStore((s) => s.setComparisonOpen);
  const isMobile = useMediaQuery('(max-width: 768px)');
  const comparison = useMapStore((s) => s.comparison);

  return (
    <>
      {!open && (
        <IconButton
          title="Open sidebar"
          onClick={toggle}
          className="fixed left-4 top-4 z-30 glass"
        >
          <Menu className="h-4 w-4" />
        </IconButton>
      )}

      <AnimatePresence>
        {open && (
          <motion.aside
            key="sidebar"
            initial={{ x: isMobile ? '-100%' : -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: isMobile ? '-100%' : -40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 28 }}
            className="glass-deep fixed left-4 top-4 z-30 flex h-[calc(100vh-2rem)] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl"
          >
            <header className="flex items-center justify-between gap-2 border-b border-surface-border/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-white shadow-sm">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold leading-tight">
                    Ohio Demographic Intelligence
                  </div>
                  <div className="text-[10px] text-ink-subtle">
                    ACS 5-Year · TIGER/Line 2023
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <ThemeToggle />
                <IconButton
                  title="Open ZIP comparison"
                  onClick={() => setComparisonOpen(true)}
                  className="relative"
                >
                  <BarChart3 className="h-4 w-4" />
                  {comparison.length > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent-500 text-[9px] font-semibold text-white">
                      {comparison.length}
                    </span>
                  )}
                </IconButton>
                <IconButton title="Collapse" onClick={toggle}>
                  <ChevronLeft className="h-4 w-4" />
                </IconButton>
              </div>
            </header>

            <div className="odi-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <SearchPanel />
              <ChoroplethSelector />
              <LayerToggles />
              <ZipInsights />
              <CountySummary />
              <SavedViews />
            </div>

            <footer className="border-t border-surface-border/70 px-4 py-2.5 text-[10px] text-ink-subtle">
              Data: US Census Bureau ACS 5-Year (2022) · TIGER/Line 2023
            </footer>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
