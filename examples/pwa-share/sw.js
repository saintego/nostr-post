// The app's service worker: nostr-post's parts (@nostr-post/pwa), from this site's root (GitHub
// Pages, PR previews; elsewhere https://saintego.github.io/nostr-post/pwa-sw.js). It keeps the app
// for offline and receives shares from other apps. A new version of the page: change 'v3'.
importScripts('../../pwa-sw.js');

NostrPostPwa.startServiceWorker({
  app: 'pwa-share',
  // The split modules' shared parts (and Evolu once sync starts) are kept as they're used
  plan: NostrPostPwa.precachePlan(
    [
      'index.html',
      'app.js',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      '../../ui.css',
      '../../split/base.js',
      '../../split/pwa.js',
      '../../split/sync.js',
    ],
    'v3',
    'pwa-share'
  ),
  // The sign-in widget, kept for offline too
  sites: ['https://saintego.github.io/nostr-shard-signer/'],
});
