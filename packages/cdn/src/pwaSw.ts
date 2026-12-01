/**
 * pwa-sw.js: the service worker's parts (@nostr-post/pwa/sw) as a classic script, for a
 * plain-HTML app's own `sw.js` on its site:
 *   importScripts('https://saintego.github.io/nostr-post/pwa-sw.js');
 *   NostrPostPwa.startServiceWorker({ plan: NostrPostPwa.precachePlan(['index.html'], 'v1') });
 */

export * from '@nostr-post/pwa/sw';
