// The app's service worker: nostr-post's parts (@nostr-post/pwa). It keeps the app for offline;
// conversations are on the device already. A new version of the page: change 'v4'.
importScripts('../../pwa-sw.js');

NostrPostPwa.startServiceWorker({
  app: 'chat-pwa',
  plan: NostrPostPwa.precachePlan(
    [
      'index.html',
      'app.js',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      '../../ui.css',
      '../../split/chat.js',
      '../../split/pwa.js',
      '../../split/sync.js',
    ],
    'v4',
    'chat-pwa'
  ),
  // The sign-in widget, kept for offline too
  sites: ['https://saintego.github.io/nostr-shard-signer/'],
});
