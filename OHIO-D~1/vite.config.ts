import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite configuration for the ODI platform.
// - Aliases "@/" to the src tree so we can avoid long relative imports.
// - Splits Mapbox out of the main vendor bundle so the rest of the app
//   can paint before the heavy GL bundle finishes downloading.
// - Pre-bundles common deps to keep dev startup snappy.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssMinify: 'lightningcss',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('mapbox-gl')) return 'mapbox';
          if (id.includes('@turf')) return 'turf';
          if (id.includes('framer-motion')) return 'motion';
          if (id.includes('@tanstack')) return 'query';
        },
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'zustand', 'clsx', 'lucide-react'],
  },
});
