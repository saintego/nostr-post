import { build, context } from 'esbuild';
import { buildEvoluWorkers, checkEvoluChunk, evoluWorkersPlugin } from './evoluWorkers.mjs';

const isWatch = process.argv.includes('--watch');

/** The split build's parts (src/<name>.ts → dist/split/<name>.js); index.ts is their sum */
const SPLIT_ENTRIES = ['base', 'plugins', 'wiki', 'calendar', 'article', 'list', 'pwa', 'sync'];

/** Next to nostr-post.js on a page, the elements both have are registered once */
const DEFINE_ONCE = `(()=>{const r=globalThis.customElements;if(!r||r.npOnce)return;const d=r.define;r.define=function(n,c,o){if(!this.get(n))d.call(this,n,c,o)};r.npOnce=true})();`;

const shared = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  sourcemap: true,
  target: ['es2022'],
  // All deps are bundled into the output — nothing external
  external: [],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
};

if (isWatch) {
  const ctx = await context({
    ...shared,
    format: 'esm',
    outfile: 'dist/nostr-post.js',
    minify: false,
  });
  await ctx.watch();
  console.log('Watching for changes…');
} else {
  // ESM — <script type="module">
  await build({
    ...shared,
    format: 'esm',
    outfile: 'dist/nostr-post.js',
    minify: true,
  });

  // IIFE — classic <script> tag (non-module)
  await build({
    ...shared,
    format: 'iife',
    globalName: 'NostrPost',
    outfile: 'dist/nostr-post.iife.js',
    minify: true,
  });

  // Split ESM: one module per part, sharing their code (chunks); field plugins load on demand
  // (plugin autoload's dynamic imports become their own chunks). Sync (Evolu) is split only:
  // its workers and wasm are files of their own (evoluWorkers.mjs)
  const split = await build({
    ...shared,
    entryPoints: {
      ...Object.fromEntries(SPLIT_ENTRIES.map((name) => [name, `src/${name}.ts`])),
      chat: 'src/chatSplit.ts',
    },
    format: 'esm',
    splitting: true,
    outdir: 'dist/split',
    entryNames: '[name]',
    chunkNames: 'chunks/[name]-[hash]',
    minify: true,
    metafile: true,
    plugins: [evoluWorkersPlugin],
  });
  await checkEvoluChunk(split.metafile, 'dist/split/chunks');

  // The chat alone: ESM (Marmot and posts' forms load on demand) and IIFE (all in one file)
  const chat = { ...shared, banner: { js: DEFINE_ONCE }, minify: true };
  await build({
    ...chat,
    entryPoints: { 'nostr-post-chat': 'src/chat.ts' },
    format: 'esm',
    splitting: true,
    outdir: 'dist',
    chunkNames: 'chat-chunks/[name]-[hash]',
  });
  await build({
    ...chat,
    entryPoints: ['src/chat.ts'],
    format: 'iife',
    globalName: 'NostrPostChat',
    outfile: 'dist/nostr-post-chat.iife.js',
  });

  // The service worker's parts as a classic script (a plain-HTML app's sw.js importScripts it)
  await build({
    ...shared,
    entryPoints: ['src/pwaSw.ts'],
    format: 'iife',
    globalName: 'NostrPostPwa',
    outfile: 'dist/pwa-sw.js',
    minify: true,
  });
  await buildEvoluWorkers('dist/split/chunks', shared);

  console.log(
    'Built dist/nostr-post.js (ESM), dist/nostr-post.iife.js (IIFE) and dist/split/ (ESM parts)'
  );
}
