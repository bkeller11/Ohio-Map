import type { ThemeMode } from '@/types';

/**
 * Surface palette consumed by both Tailwind (via CSS vars) and Mapbox layer
 * styling (read directly in JS so paint colors track theme).
 */
export const THEME_PALETTES: Record<
  ThemeMode,
  {
    surfaceBase: string;
    surfaceRaised: string;
    surfaceOverlay: string;
    surfaceBorder: string;
    ink: string;
    inkMuted: string;
    inkSubtle: string;
    countyLine: string;
    countyLineHover: string;
    zipLine: string;
    zipLineHover: string;
    waterFill: string;
  }
> = {
  light: {
    surfaceBase: '248 250 252',
    surfaceRaised: '255 255 255',
    surfaceOverlay: '255 255 255',
    surfaceBorder: '226 232 240',
    ink: '15 23 42',
    inkMuted: '71 85 105',
    inkSubtle: '148 163 184',
    countyLine: '#1e293b',
    countyLineHover: '#1d4ed8',
    zipLine: '#475569',
    zipLineHover: '#0f172a',
    waterFill: '#bae6fd',
  },
  dark: {
    surfaceBase: '11 18 32',
    surfaceRaised: '17 24 39',
    surfaceOverlay: '15 23 42',
    surfaceBorder: '30 41 59',
    ink: '226 232 240',
    inkMuted: '148 163 184',
    inkSubtle: '100 116 139',
    countyLine: '#cbd5e1',
    countyLineHover: '#60a5fa',
    zipLine: '#475569',
    zipLineHover: '#f8fafc',
    waterFill: '#0c4a6e',
  },
};
