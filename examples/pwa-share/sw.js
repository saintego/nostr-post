// The app's service worker: nostr-post's parts from the CDN (@nostr-post/pwa). It keeps the app
// for offline and receives shares from other apps. A new version of the page: change 'v3'.
importScripts('https://saintego.github.io/nostr-post/pwa-sw.js');

const CDN = 'https://saintego.github.io/nostr-post/';
NostrPostPwa.startServiceWorker({
  app: 'pwa-share',
  plan: NostrPostPwa.precachePlan(
    [
      'index.html',
      'app.js',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      `${CDN}ui.css`,
      `${CDN}split/base.js`,
      `${CDN}split/pwa.js`,
      `${CDN}split/sync.js`,
    ],
    'v3',
    'pwa-share'
  ),
  // The CDN (the modules' shared chunks, Evolu once sync starts) and the sign-in widget, kept for
  // offline as they're used
  sites: [CDN, 'https://saintego.github.io/nostr-shard-signer/'],
});
