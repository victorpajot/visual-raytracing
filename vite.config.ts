import { defineConfig } from 'vite';

export default defineConfig({
  worker: { format: 'es' },
  server: {
    headers: {
      // Isolation cross-origin (SharedArrayBuffer), comme en production via public/_headers.
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
