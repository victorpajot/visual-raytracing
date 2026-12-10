import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'node:path';

const isolation = {
  // Isolation cross-origin (SharedArrayBuffer), comme en production via public/_headers.
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  plugins: [svelte()],
  worker: { format: 'es' },
  appType: 'spa',
  build: {
    rollupOptions: {
      input: { app: resolve(import.meta.dirname, 'index.html'), bench: resolve(import.meta.dirname, 'bench.html') },
    },
  },
  server: { headers: isolation },
  preview: { headers: isolation },
  test: { include: ['tests/**/*.test.ts'] },
});
