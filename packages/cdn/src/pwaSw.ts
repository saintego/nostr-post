/**
 * pwa-sw.js: the service worker's parts (@stufftr/pwa/sw) as a classic script, for a
 * plain-HTML app's own `sw.js` on its site:
 *   importScripts('https://stufftr-org.github.io/kit/pwa-sw.js');
 *   NostrPostPwa.startServiceWorker({ plan: NostrPostPwa.precachePlan(['index.html'], 'v1') });
 */

export * from '@stufftr/pwa/sw';
