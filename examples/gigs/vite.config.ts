import { sqliteWasmFallback } from '@nostr-post/local/build';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative paths: the build is a static site served from any folder (an nsite, PR previews)
export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  plugins: [react()],
  // Evolu (synced drafts) runs SQLite in a worker: its wasm isn't pre-bundled
  optimizeDeps: { exclude: ['@evolu/sqlite-wasm'] },
  // Its database worker loads SQLite's wasm from the main CDN where this site's copy doesn't load
  // (an nsite whose servers refuse .wasm files, #504)
  worker: { format: 'es', plugins: () => [sqliteWasmFallback()] },
}));
