/**
 * @nostr-post/pwa/vite - The Vite plugin (#451): writes `manifest.webmanifest` and `sw.js` into
 * the build, and links the manifest and the theme colors from `index.html`. The service worker
 * keeps the built files for offline (`precachePlan`, named by a hash of their contents, so a new
 * build is a new version); by default it's `startServiceWorker` of `/sw`, or the app's own
 * (`serviceWorker.entry`) that uses `/sw`'s parts and reads the plan from
 * `self.__NOSTR_POST_PRECACHE__`.
 */

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { build } from 'esbuild';
import type { Plugin } from 'vite';
import {
  buildWebManifest,
  type ShareTargetOptions,
  themeColorMeta,
  type WebManifestOptions,
} from './manifest';
import { precachePlan, shellFiles } from './precache';

export interface PwaPluginOptions extends WebManifestOptions {
  /** Names the app's caches; default the manifest's short name */
  app?: string;
  /**
   * The service worker: `false` for none (the manifest only); `entry`: the app's own source,
   * bundled (it reads the plan from `self.__NOSTR_POST_PRECACHE__`)
   */
  serviceWorker?: false | { entry?: string };
  /**
   * What is kept at install: `start` (default) what the app needs to start (the entry, what it
   * imports, styles, the public files); the rest is kept once used. `all`: every built file
   */
  precache?: 'start' | 'all';
  /** Files left out of the offline shell (e.g. large media), besides maps and the worker */
  exclude?: RegExp[];
}

const MANIFEST = 'manifest.webmanifest';
const SW = 'sw.js';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'app';

/** The files of the public folder, relative to it */
const publicFiles = (dir: string): string[] => {
  if (!dir || !existsSync(dir)) return [];
  const walk = (at: string): string[] =>
    readdirSync(at).flatMap((name) => {
      const path = join(at, name);
      return statSync(path).isDirectory()
        ? walk(path)
        : [relative(dir, path).replaceAll('\\', '/')];
    });
  return walk(dir);
};

/** The parts of the build's output the plugin reads (Rollup's and Rolldown's shapes) */
type BuiltFile =
  | { type: 'asset'; source: string | Uint8Array }
  | {
      type: 'chunk';
      code: string;
      isEntry: boolean;
      imports: string[];
      viteMetadata?: { importedCss?: Set<string>; importedAssets?: Set<string> };
    };
type Bundle = Record<string, BuiltFile>;

/** The files the app needs to start: the entries, what they import (not lazily), their styles */
const startFiles = (bundle: Bundle): string[] => {
  const files = new Set<string>(Object.keys(bundle).filter((name) => name.endsWith('.html')));
  const visit = (name: string) => {
    const chunk = bundle[name];
    if (!chunk || files.has(name)) return;
    files.add(name);
    if (chunk.type !== 'chunk') return;
    const meta = chunk.viteMetadata;
    for (const css of meta?.importedCss ?? []) files.add(css);
    for (const asset of meta?.importedAssets ?? []) files.add(asset);
    for (const imported of chunk.imports) visit(imported);
  };
  for (const [name, chunk] of Object.entries(bundle)) {
    if (chunk.type === 'chunk' && chunk.isEntry) visit(name);
  }
  return [...files];
};

/** The default service worker: every part of `/sw` together */
const defaultWorker = (app: string, shareTarget: WebManifestOptions['shareTarget']) => {
  const share =
    shareTarget === undefined || shareTarget === false
      ? 'false'
      : JSON.stringify({ action: (shareTarget as ShareTargetOptions).action });
  return `import { startServiceWorker } from '@nostr-post/pwa/sw';
startServiceWorker({ plan: self.__NOSTR_POST_PRECACHE__, app: ${JSON.stringify(app)}, shareTarget: ${share} });`;
};

/** A hash of the shell's contents: the cache's version, new with each build that changes it */
const contentHash = (files: string[], bundle: Bundle, publicDir: string): string => {
  const hash = createHash('sha256');
  for (const file of files) {
    const built = bundle[file];
    if (!built) hash.update(readFileSync(join(publicDir, file)));
    else hash.update(built.type === 'chunk' ? built.code : built.source);
  }
  return hash.digest('hex').slice(0, 12);
};

/** The service worker's code: the default one or the app's own, with the plan before it */
const buildWorker = async (
  plan: ReturnType<typeof precachePlan>,
  root: string,
  options: PwaPluginOptions,
  app: string
): Promise<string> => {
  const entry = options.serviceWorker ? options.serviceWorker.entry : undefined;
  const source = entry
    ? { entryPoints: [resolve(root, entry)] }
    : {
        stdin: {
          contents: defaultWorker(app, options.shareTarget),
          resolveDir: root,
          loader: 'js' as const,
        },
      };
  const worker = await build({
    ...source,
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    target: 'es2022',
    banner: { js: `self.__NOSTR_POST_PRECACHE__=${JSON.stringify(plan)};` },
  });
  return worker.outputFiles[0]?.text ?? '';
};

export function nostrPostPwa(options: PwaPluginOptions): Plugin {
  const app = slug(options.app ?? options.shortName ?? options.name);
  let root = process.cwd();
  let publicDir = '';
  const manifestJson = () => `${JSON.stringify(buildWebManifest(options), null, 2)}\n`;
  return {
    name: 'nostr-post-pwa',
    configResolved(config) {
      root = config.root;
      publicDir = config.publicDir;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.endsWith(`/${MANIFEST}`)) return next();
        res.setHeader('content-type', 'application/manifest+json');
        res.end(manifestJson());
      });
    },
    transformIndexHtml() {
      const icon = options.icons.find((i) => i.purpose !== 'maskable') ?? options.icons[0];
      return [
        { tag: 'link', attrs: { rel: 'manifest', href: MANIFEST }, injectTo: 'head' },
        ...themeColorMeta(options.tokens).map((meta) => ({
          tag: 'meta',
          attrs: { name: 'theme-color', ...meta },
          injectTo: 'head' as const,
        })),
        ...(icon
          ? [
              {
                tag: 'link',
                attrs: { rel: 'apple-touch-icon', href: icon.src },
                injectTo: 'head' as const,
              },
            ]
          : []),
        {
          tag: 'meta',
          attrs: { name: 'mobile-web-app-capable', content: 'yes' },
          injectTo: 'head',
        },
      ];
    },
    async generateBundle(_output, output) {
      const bundle = output as unknown as Bundle;
      this.emitFile({ type: 'asset', fileName: MANIFEST, source: manifestJson() });
      if (options.serviceWorker === false) return;
      const built = options.precache === 'all' ? Object.keys(bundle) : startFiles(bundle);
      const files = shellFiles([...built, ...publicFiles(publicDir)], options.exclude);
      const plan = precachePlan(files, contentHash(files, bundle, publicDir), app, {
        byContent: true,
      });
      const worker = await buildWorker(plan, root, options, app);
      this.emitFile({ type: 'asset', fileName: SW, source: worker });
    },
  };
}
