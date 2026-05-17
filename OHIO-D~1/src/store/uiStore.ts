import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { SavedView, ThemeMode } from '@/types';

interface UIState {
  theme: ThemeMode;
  sidebarOpen: boolean;
  comparisonOpen: boolean;
  savedViews: SavedView[];

  setTheme(t: ThemeMode): void;
  toggleTheme(): void;
  toggleSidebar(): void;
  setSidebar(v: boolean): void;
  setComparisonOpen(v: boolean): void;

  saveView(view: SavedView): void;
  deleteView(id: string): void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme:
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light',
      sidebarOpen: true,
      comparisonOpen: false,
      savedViews: [],

      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebar: (sidebarOpen) => set({ sidebarOpen }),
      setComparisonOpen: (comparisonOpen) => set({ comparisonOpen }),

      saveView: (view) =>
        set((s) => ({
          savedViews: [view, ...s.savedViews.filter((v) => v.id !== view.id)].slice(
            0,
            12,
          ),
        })),
      deleteView: (id) =>
        set((s) => ({ savedViews: s.savedViews.filter((v) => v.id !== id) })),
    }),
    {
      name: 'odi:ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        theme: s.theme,
        sidebarOpen: s.sidebarOpen,
        savedViews: s.savedViews,
      }),
    },
  ),
);
