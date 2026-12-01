// The app's service worker: nostr-post's parts from the CDN (@nostr-post/pwa). It keeps the app
// for offline and receives shares from other apps. A new version of the page: change 'v2'.
importScripts('https://saintego.github.io/nostr-post/pwa-sw.js');

const CDN = 'https://saintego.github.io/nostr-post/';
NostrPostPwa.startServiceWorker({
  app: 'pwa-share',
  plan: NostrPostPwa.precachePlan(
    [
      'index.html',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      `${CDN}nostr-post.js`,
      `${CDN}ui.css`,
    ],
    'v2',
    'pwa-share'
  ),
  // The CDN and the sign-in widget, kept for offline too
  sites: [CDN, 'https://saintego.github.io/nostr-shard-signer/'],
});
