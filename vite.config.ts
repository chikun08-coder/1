import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || '.', '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
                return 'vendor-react';
              }
              if (id.includes('/firebase/') || id.includes('/@firebase/')) {
                return 'vendor-firebase';
              }
              if (id.includes('/ts-fsrs/')) {
                return 'vendor-fsrs';
              }
              if (id.includes('/lucide-react/')) {
                return 'vendor-icons';
              }
            }
            if (id.includes('/src/data/pastExams/')) {
              return 'data-past-exams';
            }
            if (
              id.includes('/src/data/residentTheories.ts') ||
              id.includes('/src/data/liquorTheories.ts')
            ) {
              return 'data-theories';
            }
            if (
              id.includes('/src/data/tacVol1Cards.ts') ||
              id.includes('/src/data/tacVol2Cards.ts') ||
              id.includes('/src/data/tacVol3Cards.ts') ||
              id.includes('/src/data/tacVol4Cards.ts') ||
              id.includes('/src/data/liquorPastAnkiCards.ts') ||
              id.includes('/src/data/liquorPastExams.ts')
            ) {
              return 'data-anki-seed';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
