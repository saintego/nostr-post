/**
 * Evolu (sync, `split/sync.js`) in the split build. Evolu starts its two workers from files next
 * to its own code and SQLite's wasm next to that; a bundler app (Vite) copies them to the app's
 * site. Here they're built into `split/chunks/` beside Evolu's chunk, with the wasm, and Evolu's
 * `new Worker(…)` calls go through `crossOriginWorker` (src/crossOriginWorker.ts), so a page on
 * another site than the CDN can start them.
 */

import { copyFile, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withSqliteWasmFallback } from '@nostr-post/local/build';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const evoluWeb = dirname(fileURLToPath(import.meta.resolve('@evolu/web')));
const EVOLU_JS = /@evolu[\\/]web[\\/]dist[\\/]src[\\/]local-first[\\/]Evolu\.js$/;
const WASM_URL_JS = /@evolu[\\/]sqlite-wasm[\\/]dist[\\/]src[\\/]WasmUrl\.js$/;
const WORKER_CALLS = /new (Worker|SharedWorker)\(new URL\(/g;
/** Evolu's worker files, as Evolu.js names them */
const WORKERS = ['Db.worker', 'Shared.worker'];

/** Evolu's worker calls go through crossOriginWorker (the main split build) */
export const evoluWorkersPlugin = {
  name: 'evolu-workers',
  setup(b) {
    b.onLoad({ filter: EVOLU_JS }, async ({ path }) => {
      const code = await readFile(path, 'utf8');
      const calls = code.match(WORKER_CALLS)?.length ?? 0;
      if (calls !== 3) throw new Error(`Evolu.js: expected 3 worker calls, found ${calls}`);
      const helper = join(here, 'src/crossOriginWorker.ts');
      return {
        contents: `import { crossOriginWorker as __npWorker } from ${JSON.stringify(helper)};\n${code.replace(
          WORKER_CALLS,
          '__npWorker($1, new URL('
        )}`,
        loader: 'js',
        resolveDir: dirname(path),
      };
    });
  },
};

/**
 * Builds Evolu's workers into `outdir` (`split/chunks`, where Evolu's chunk is), with SQLite's
 * wasm beside them
 */
export async function buildEvoluWorkers(outdir, shared) {
  let wasm;
  await build({
    ...shared,
    entryPoints: Object.fromEntries(
      WORKERS.map((name) => [name, join(evoluWeb, `local-first/${name}.js`)])
    ),
    format: 'esm',
    outdir,
    minify: true,
    plugins: [
      {
        // Where the site's own copy doesn't load (an nsite whose servers refuse .wasm), the main
        // CDN's, if it's the same build (#504)
        name: 'sqlite-wasm-fallback',
        setup(b) {
          b.onLoad(
            { filter: /@evolu[\\/]web[\\/]dist[\\/]src[\\/]Sqlite\.js$/ },
            async ({ path }) => ({
              contents: withSqliteWasmFallback(await readFile(path, 'utf8'), path),
              loader: 'js',
              resolveDir: dirname(path),
            })
          );
        },
      },
      {
        name: 'sqlite-wasm-url',
        setup(b) {
          b.onLoad({ filter: WASM_URL_JS }, async ({ path }) => {
            wasm = join(dirname(path), '../wasm/sqlite3.wasm');
            const code = await readFile(path, 'utf8');
            const from = 'new URL("../wasm/sqlite3.wasm", import.meta.url)';
            if (!code.includes(from)) throw new Error('WasmUrl.js: wasm URL not found');
            return {
              contents: code.replaceAll(from, 'new URL("sqlite3.wasm", import.meta.url)'),
              loader: 'js',
            };
          });
        },
      },
    ],
  });
  if (!wasm) throw new Error("Evolu's workers didn't load SQLite's wasm URL");
  await copyFile(wasm, join(outdir, 'sqlite3.wasm'));
}

/** Evolu's worker URLs are relative to its chunk: it must be in `chunks/`, beside the workers */
export async function checkEvoluChunk(metafile, chunksDir) {
  const holders = Object.entries(metafile.outputs)
    .filter(([, out]) => Object.keys(out.inputs).some((input) => EVOLU_JS.test(input)))
    .map(([file]) => file);
  const outside = holders.filter((file) => relative(chunksDir, dirname(file)) !== '');
  if (holders.length === 0 || outside.length > 0) {
    throw new Error(`Evolu must be in ${chunksDir} only, found in: ${holders.join(', ')}`);
  }
}
