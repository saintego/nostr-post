/**
 * The app shell a service worker keeps for offline: the built files that make the app start.
 * Pure: the `/vite` plugin gives it the build's files; a plain-HTML app lists its own.
 */

export interface PrecachePlan {
  /** The cache's name: changes with the files, so a new version starts a new cache */
  cacheName: string;
  /** URLs relative to the service worker's scope */
  urls: string[];
  /**
   * The version is a hash of the files' contents (the `/vite` plugin): a file of the shell is
   * served from the cache, a new build being a new cache. Otherwise (a version written by hand)
   * the shell comes from the network first, asking the server whether it changed, and from the
   * cache offline: an unchanged version can't leave an app on old files (#517)
   */
  byContent?: boolean;
}

const SKIPPED = [/\.map$/, /(^|\/)sw\.js$/, /\.webmanifest$/, /(^|\/)\.[^/]+$/];

/** The shell's files: the build's output, without source maps, the worker itself and dot files */
export const shellFiles = (files: string[], exclude: RegExp[] = []): string[] =>
  [...new Set(files)]
    .filter((file) => ![...SKIPPED, ...exclude].some((pattern) => pattern.test(file)))
    .sort();

/**
 * A plan for these files; `version` names the cache (changing it drops the old one).
 * `byContent`: the version is a hash of the files' contents (see `PrecachePlan`)
 */
export const precachePlan = (
  urls: string[],
  version: string,
  app = 'app',
  options: { byContent?: boolean } = {}
): PrecachePlan => ({
  cacheName: `nostr-post-pwa:${app}:${version}`,
  urls: urls.includes('./') ? urls : ['./', ...urls],
  ...(options.byContent ? { byContent: true } : {}),
});

/** The prefix of every cache this package makes for `app` (older versions are deleted) */
export const cachePrefix = (app = 'app'): string => `nostr-post-pwa:${app}:`;

/** Messages between the page and the service worker */
export const PWA_MESSAGE = {
  /** Page → waiting worker: take over now (the user chose "Reload") */
  skipWaiting: 'nostr-post-pwa:skip-waiting',
} as const;
