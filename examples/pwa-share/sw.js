// The app's service worker: nostr-post's parts (@nostr-post/pwa), from this site's root (GitHub
// Pages, PR previews; elsewhere https://saintego.github.io/nostr-post/pwa-sw.js). It keeps the app
// for offline and receives shares from other apps. A new version of the page: change 'v2'.
importScripts('../../pwa-sw.js');

NostrPostPwa.startServiceWorker({
  app: 'pwa-share',
  plan: NostrPostPwa.precachePlan(
    [
      'index.html',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      '../../nostr-post.js',
      '../../ui.css',
    ],
    'v2',
    'pwa-share'
  ),
  // The sign-in widget, kept for offline too
  sites: ['https://saintego.github.io/nostr-shard-signer/'],
});
