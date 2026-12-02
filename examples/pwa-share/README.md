# Share into a post (PWA example)

A plain-HTML installable app (no build) on `@nostr-post/pwa` from the CDN: share a link, text or a
photo from another app and it opens here as a new post (the text in the post, photos in its media
field).

- `sw.js` is the CDN's service worker parts (`importScripts('…/pwa-sw.js')`) and the files kept for
  offline; change its version (`'v2'`) when the page changes.
- `index.html`: `registerServiceWorker('sw.js')`, `onShare` into the composer (`sharedText` as its
  `prefill`, files with `addFilesToComposer`), `<nostr-post-install>`, `<nostr-post-update>`,
  `<nostr-post-offline>`. An optional post type (a manifest's address or JSON) is kept on the device.
- `manifest.webmanifest`: hand-written here; `buildWebManifest` from the package makes one.

It loads nostr-post from its site's root (`../../`), as GitHub Pages and the PR previews serve it,
so a preview tests that PR's build. A copy on another site uses
`https://saintego.github.io/nostr-post/` instead (in `index.html` and `sw.js`).

## Run it

Service workers need `localhost` or HTTPS:

```bash
pnpm preview:pages   # builds the site, then open /examples/pwa-share/
```

Install it (Chrome or Edge: "Install app"), then share from another app: Android lists it in the
share sheet. iPhone and iPad don't let web apps receive shares; paste there.

Without a phone, a form posted to `share-target` from the page itself goes through the service
worker the same way (a share target is a form post): the page opens with the shared text.
