import { sqliteWasmFallback } from '@nostr-post/local/build';
import { nostrPostPwa } from '@nostr-post/pwa/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative paths: the build is a static site served from any folder (an nsite, PR previews)
export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  plugins: [
    react(),
    // Installable on phones: manifest, offline app shell, and shares from other apps (a gig's
    // post or link opens Add a gig with it)
    nostrPostPwa({
      name: 'Gigs on Nostr',
      shortName: 'Gigs',
      description: 'Concerts and parties near you, on Nostr',
      categories: ['music', 'entertainment', 'social'],
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shareTarget: true,
    }),
  ],
  // Evolu (synced drafts) runs SQLite in a worker: its wasm isn't pre-bundled
  optimizeDeps: { exclude: ['@evolu/sqlite-wasm'] },
  // Its database worker loads SQLite's wasm from the main CDN where this site's copy doesn't load
  // (an nsite whose servers refuse .wasm files, #504)
  worker: { format: 'es', plugins: () => [sqliteWasmFallback()] },
}));
