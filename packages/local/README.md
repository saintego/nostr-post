# @nostr-post/local

Events that live on the device beside the relays ([#460](https://github.com/saintego/nostr-post/issues/460)):
**event stores** (where events are read from and published to) and the **outbox**: posts that
aren't published at once, in one queue ([#268](https://github.com/saintego/nostr-post/issues/268)):

- **Drafts:** a post the user is still working on, unsigned and editable.
- **Timed posts:** signed now, sent at a set time.
- **Upload later:** photos uploaded on wifi or on request, and the post published after.

It depends only on `@nostr-post/signer` (and nostr-tools, loaded only to check signatures of
events it caches). The main entry has no browser dependencies: it works
against a storage interface; `/web` keeps it in the browser and shows the queue.

## Event stores

An `EventStore` is where events are read from and published to. The relays are the default;
an offline cache and private stores implement the same interface, so views, composers and the
outbox work with any of them.

- `query(filters, { onUpdate?, waitForAll? })`: its events matching any filter, newest first, as
  a `Result`
- `subscribe(filters, onEvent)`: each new matching event, until the returned function is called
- `publish(event, { relays? })`: keeps or sends a signed event; `Result` of `{ store, accepted? }`
- `name` (shown where an event came from) and `capabilities`: `{ deletion, private, offline }`.
  A `private` store's events must never be reposted to a public one.

Stores:

- `relayStore({ relays?, publishRelays? })`: today's behaviour. Reads through `fetchEvents`,
  subscribes over the shared relay connections, publishes to the author's write relays (or the
  event's `relays`).
- `memoryStore(name?)`: in memory, for tests and servers; `remove(ids)`. It follows the rules of
  every local store: a newer version of a replaceable or addressable event replaces the older one
  (`versionKey`, `isNewerVersion`), ephemeral events aren't kept.

Using them:

- `readThrough(store, { keep? })`: every read in nostr-post (`fetchEvents`: feeds, views,
  domains) also asks the store, which answers offline when no relay does, and the store keeps
  what relays return and what the user publishes (`keep(event, from)` chooses; `from` is the relay
  or `publish`). Returns the function that stops it. Built on `@nostr-post/signer`'s
  `addReadSource`; `sourcesFoundIn(id)` there says which stores an event came from.
- `publishTo(store)`: the outbox's `publish` job sending to a store instead of the relays:
  `createOutbox(storage, { publish: publishTo(store) })`.
- `selectEvents(events, filters)`: the events matching the filters, newest first, each `limit`
  applied (for writing a store).

## Offline cache

`cacheStore(backend, { plan, verify?, now? })`: the event store that keeps events on the device
([#453](https://github.com/saintego/nostr-post/issues/453)). It keeps only what its **keep plan**
names, and only events whose signature checks (nostr-tools' `verifyEvent`, loaded on first use;
`publish` fails with `Invalid signature` otherwise). With `readThrough(store)` every read answers
from it too, offline alone.

- `KeepPlan`: `{ pubkey?, follows?, conversations?, seen? }`. The user's own events, the authors
  they follow (default: from the user's follow list once it's cached), open conversations (the
  root ids: the root and every reply), and with `seen` every other event read. A function
  `() => KeepPlan` follows the signed-in user.
- `keepCategory(event, plan)`: `'own'`, `'followed'`, `'conversation'`, `'seen'` or undefined
  (not kept); `followsIn(followList)`.
- Each record (`CachedRecord`) notes its `category`, `size`, `storedAt` and `usedAt` (updated on
  every read), for the storage budget.
- `CacheBackend`: `candidates(filter)` (records that may match; the store filters exactly),
  `get`, `put`, `remove(keys)`, `all()`, `touch(keys, at)`. `memoryCacheBackend()` for tests;
  IndexedDB in `/idb`.
- `remove(ids)` removes events.
- `precacheOwnEvents(store, pubkey, { relays?, pageSize?, pages? })`: loads the user's own
  events page by page (default 5 pages of 500, from their NIP-65 relays).

## Relay helpers

Pure functions for reading and writing several relays carefully
([#469](https://github.com/saintego/nostr-post/issues/469)), ported from
[nostr-shard-signer](https://github.com/saintego/nostr-shard-signer) (`bunker/src/lib`) so both
projects share one copy.

- **Quorum reads:** `queryRelays(filters, relays, { all?, maxMs? })` answers once
  `QUERY_QUORUM` (3) relays answered and one holds an event, or what answered within
  `QUERY_WAIT_MS` (4 s); "nothing there" (`[]`) only when at least `MIN_EMPTY_ANSWERS` (2) relays
  answered empty, else `null` (can't say: don't create what isn't found). `all` waits for every
  relay. Built from `firstAnswers(tasks, quorum, maxMs, found?)`, `readAnswers`, `queryEach`
  (with your own per-relay answer) and `queryOne(relay, filters)`, which rejects when a relay
  refuses or fails, so a refusal never counts as "nothing there".
- **Republish rule:** before sending a signed copy again, read every relay and skip anything with
  a newer version anywhere, so an old copy never rolls back a replaceable event.
  `republishItems(events, appRelays)` (newest per address, with the author's NIP-65 write
  relays), `checkItems(items, query)` → `'none' | 'newer' | 'unknown'` per item,
  `tickedByDefault(kind, state)` (only `'none'`, and never profiles, follow lists and relay
  lists: the user ticks those), `newestPerAddress`, `addressFilter`, `newerState`, `writeRelaysOf`.
  Pass verified events (the offline cache keeps only those).
- **Spaced publishing:** `publishSpaced(events, relays, { publishOne?, spacingMs?, retries? })`:
  relays in parallel, events to one relay spaced out (1.5 s), retried with backoff after a rate
  limit; `duplicate:` counts as sent and "have newer" as `newer`. One result per event and relay,
  never throws; `publishedEnough(results, id, atLeast = 2)`.
- **Relay findings:** `RELAY_FINDINGS` and `relayFinding(url)`: which public relays kept, dropped,
  refused or rate-limited events in the signer's tests (`keeps`, `drops`, `refuses`,
  `rate-limits`, with a note and the source).

## Storage budget

How much each category of the offline cache may take
([#455](https://github.com/saintego/nostr-post/issues/455)). Over budget, the least recently read
events go first. The user's own events are never evicted (`PROTECTED_CATEGORIES`); drafts and the
outbox live in their own storage and aren't touched.

- `StorageBudget`: bytes per category (`followed`, `conversation`, `seen`); `DEFAULT_BUDGET` is
  20 MB, 10 MB and 20 MB.
- `applyBudget(store, budget?)`: makes the cache fit; returns `{ count, bytes }` freed.
  `startOfflineCache` applies it at start and after loading own events (`budget` option, `false`
  for none).
- `usageByCategory(records)`: `{ count, bytes }` per category; `evictionPlan(records, budget)`: the
  records to evict; `recordsIn(records, category)` and `evict(store, records)` for "free space"
  actions the user confirms.

## Relay health

Which of the user's own events their relays dropped, and sending the signed copies again (no key
needed) ([#454](https://github.com/saintego/nostr-post/issues/454)). It reports and re-sends on
request; it never picks or pays for a relay.

- `runRelayHealth(store, pubkey, { relays?, minAgeSeconds?, max? })`: checks the own events in
  the offline cache against the user's write relays (their cached NIP-65 list, else
  `getPublishRelays`). Run it on app open when `healthCheckDue(lastCheckedAt, now, every?)` (once
  a day by default, `HEALTH_INTERVAL_SECONDS`).
- `HealthReport`: `{ checkedAt, relays: RelayReport[] }`; a `RelayReport` is `{ relay, answered,
  checked, missing, finding? }`. `answered: false` means the relay refused or failed: nothing is
  known, so nothing counts as missing. A newer version on the relay isn't missing.
- `ownEventsToCheck(records, pubkey, { minAgeSeconds = 600, max = 200 })`: the user's settled
  events, newest version per address, no deletions, ephemeral or NIP-70 protected events.
- `checkRelayHealth(events, relays, { answerOf?, batch? })`: reads each relay by ids (100 per
  read, one read at a time per relay), then by address for those not found.
- `planReupload(report, { relays? })`: the events to send again, back to the relays that dropped
  them or to `relays` the user chose. Every relay is read first (the republish rule): anything with
  a newer version anywhere is left out, and profiles, follow lists and relay lists aren't ticked
  unless the user ticks them (`ticked`). `reupload(plan)` sends the ticked ones, spaced out
  (`publishSpaced`).

## `/idb`

- `startOfflineCache({ name?, plan?, precache? })`: turns the offline cache on in the browser:
  an IndexedDB cache (`nostr-post-cache`) that every read goes through, keeping the signed-in
  user's events (`knownPublicKey`), their follows and what `plan` adds; it loads the user's own
  events when they sign in (`precache: false` turns that off). Returns `{ store, stop }`; `stop()`
  stops reading through it, the data stays.
- `indexedDbCache(name?)`: the `CacheBackend` in IndexedDB (indexes on id, author and kind).

## Items

An `OutboxItem` holds signed events (`events`, the post first, then the events it links, e.g.
the pages it created), the files to upload first (`uploads`), or, for a draft, unsigned form
data (`draft`). Its `state`:

`draft` → `waiting` → `uploading` → `publishing` → `published` (it leaves the outbox), or `failed`
with the reason in `error` (`attempts` counts them). An item still `uploading` or `publishing`
after `INTERRUPTED_AFTER_SECONDS` (10 minutes) was interrupted (the page closed or was suspended
while it ran, or the signer never answered): `isInterrupted(item)`; it runs again from where it
stopped, files already uploaded stay uploaded. Also in the same page: a run hanging that long is
taken over by the next one, and stops without saving or sending if it ever goes on.

- `signedItem({ pubkey, events, uploads?, title?, sendAt?, wifiOnly? })`, `draftItem({ pubkey, draft, title? })`
- `nextStep(item, { now?, wifi?, force? })`: `'upload'`, `'publish'`, `'wait'` (a timed post's
  time hasn't come, or its files wait for wifi) or `'none'` (a draft, running, failed). `force`
  is the user asking: upload now, retry, send now.
- `withState(item, state, { error? })`, `isLate(item)` (a timed post past its time),
  `waitingFor(item)` (seconds), `titleOf(event)`

Items belong to a pubkey: list and run them per signed-in user, so another signer in the same
browser doesn't see or send them.

## Capturing a publish

`captureEvents(publish)` runs the app's usual publish (e.g. the composer's, with its publish
hooks), but every event it would send is collected instead (signer's `setPublishCapture`). So
pages the venue hub creates and plugins' events are signed now too, and nothing needs the signer
later:

```ts
import { captureEvents, createOutbox, memoryStorage, signedItem } from '@nostr-post/local';

const outbox = createOutbox(memoryStorage());
const { events } = await captureEvents(() => publishMyPost());
await outbox.add(signedItem({ pubkey, events }));
// later
await outbox.runAll(pubkey);
```

## The outbox

`createOutbox(storage, jobs?)` returns:

- `list(pubkey?)`, `add(item, files?)` (files by `fileKey`), `update(item)`, `remove(id)` (with its files)
- `run(id, conditions?)`: uploads the item's files (`jobs.upload(upload, file, { signal })`, with the
  authorization signed at capture), then sends its events (`jobs.publish`, default the signer's
  `publishSignedEvents`; in test mode only logged). A published item is removed. A failed one
  keeps the reason and only the events not sent yet, for a retry (`force: true`).
- `cancel(id)`: stops an item uploading or publishing (a hanging upload or signer): the upload's
  `signal` aborts, and the item fails with `CANCELLED` as its error, to retry (files uploaded so
  far stay) or remove
- `runAll(pubkey, conditions?)`: every item with a step to take now
- `subscribe(listener)`: `{ type: 'added' | 'updated' | 'removed', item }` on every change

## Storage

Items and files are kept apart: items are small records that could sync between devices,
files are photos that stay on the device.

- `OutboxItemStore`: `items(pubkey?)`, `putItem`, `removeItem`
- `OutboxFileStore`: `putFile(key, blob)`, `file(key)`, `removeFile`
- `OutboxStorage` is both; `combineStorage(items, files)` makes one from the two, e.g. synced
  items with local files. `memoryStorage()` keeps everything in memory (tests, servers).

## Actions

`itemActions(item)`: what the user can do with it: `'edit'` (a draft), `'upload-now'` (files
waiting for wifi), `'send-now'` (a timed post before its time), `'retry'` (failed or interrupted), `'cancel'` (running), `'remove'` (not while running).
`pendingBytes(item)`: bytes still to upload.

## `/web`

- `indexedDbStorage(name?)`: items and their files in IndexedDB (photos are far too big for
  localStorage). `requestPersistentStorage()` asks the browser to keep the site's data.
- `browserOutbox()`: the page's one outbox, in IndexedDB, with the jobs packages register
  (`registerOutboxJobs({ upload })`, e.g. plugin-media's upload). `setBrowserOutboxItems(store)`,
  before it's first used, keeps its items in another store (e.g. synced); files stay in IndexedDB.
- `startOutboxRunner(outbox?, { pubkey?, intervalMs? })`: runs due items now, every 30 s (timed
  posts), when the browser comes online and when the connection changes; returns `stop()`.
  `ensureOutboxRunner()` starts it once for the browser outbox: the queue element and the composer
  call it; call it at app start so timed posts and waiting uploads go before either is shown.
- `connectionConditions()`: `{ wifi }` from the Network Information API: true on wifi or
  ethernet, false on mobile data or with data saving on, unknown elsewhere (Safari, Firefox,
  desktop Chrome). Items with `wifiOnly` then wait for "Upload now".
- `<nostr-post-outbox>`: the queue. Each item with its thumbnail, title, state, size to upload,
  how long it has waited, a timed post's time (and "late" when the app was closed then), the
  reason it failed, and its actions; "Send all now". Edit fires `outbox-edit` with the item.
  Properties: `outbox` (default `browserOutbox()`), `pubkey` (default the signer's), `messages`
  (`DEFAULT_OUTBOX_MESSAGES`). Dark theme with a `dark` class on an ancestor.
- `<nostr-post-storage>`: the storage manager. Space used and available (`storageEstimate()`:
  `navigator.storage`), whether the browser keeps the data, with "Keep data on this device"
  (`requestPersistentStorage`) and the browsers' eviction rules (Safari) when it doesn't; the offline
  cache's categories with their size, and "Free space" per category after the user confirms; the
  outbox. The user's own events and the outbox are always kept. Properties: `store` (the offline
  cache), `outbox` (default `browserOutbox()`), `messages` (`DEFAULT_STORAGE_MESSAGES`). Parts:
  `container`, `title`, `content`, `card`, `label`, `hint`, `badge`, `actions`, `button`, `primary`.
- `<nostr-post-relay-health>`: the notice when relays dropped some of the user's events. With
  `.store` (the offline cache, e.g. `startOfflineCache().store`) it runs `runRelayHealth` when due
  (last check per user in localStorage), or shows a given `.report`. Per relay: "Send them again"
  (asks before sending a profile, follow list or relay list), "Use another relay" (fires
  `relay-health-other` with `{ relay, missing }`: the app picks a relay, then
  `planReupload(report, { relays })`), "Find a relay" linking to `relay-page` (e.g. a paid relay's
  page), Dismiss. Properties: `store`, `report`, `pubkey` (default the signed-in user), `relay-page`,
  `every` (seconds between checks), `messages` (`DEFAULT_RELAY_HEALTH_MESSAGES`). Parts:
  `container`, `card`, `title`, `hint`, `content`, `label`, `actions`, `button`, `primary`.

Browsers may clear a site's data: Safari after 7 days without use unless the app is installed on
the home screen. The queue warns when items have waited for days.

## Upload later

Off unless a page wants it: the composer's `upload-later` offers it in media fields (a field's
`uploadLater: false` refuses it), like `drafts` and `schedule`; `setComposerDefaults` of
`@nostr-post/web` turns them on for every composer of the page, also the "Add" dialogs packages
open. A page without them never
queues anything, and shows no outbox. A field prepares a file now and defers it (`deferUpload(upload, file)`): plugin-media shrinks
and hashes the photo, signs its Blossom authorization (kind 24242, for 7 days) and knows its final
URL (`<server>/<sha256>.<ext>`). The composer finds the deferred files its form data uses
(`deferredUploadsIn(formData)`), captures the publish and queues the post with them, `wifiOnly`
(`forgetDeferredUploads` once queued). The outbox uploads them with the upload job (plugin-media
registers `uploadPrepared`), checks the server stored the same hash, and only then publishes:
publishing first would show broken images. `deferredUpload(url)` gives a file not uploaded yet,
e.g. for a preview.

## Drafts

The composer's `drafts` attribute adds "Save draft": `saveDraftItem(outbox, { pubkey, manifest,
formData, dTag?, draftId? })` (`@nostr-post/posts`; `@nostr-post/web`'s `saveDraft` with the
browser outbox) stores a `draft` item with the form data, unsigned, and
the manifest (or a published manifest's address), with its photos to upload later (their files
kept with it). `<nostr-post-outbox>` fires `outbox-edit` for a draft; `openDraft(item)` (`@nostr-post/web`; `draftForComposer(outbox, item)` in posts) gives what
a composer needs (`manifest` or `manifestRef`, `prefill`, `dTag`, `draftId`) and defers its photos
again, so publishing it queues them:

```js
outboxElement.addEventListener('outbox-edit', async (e) => {
  Object.assign(composer, await openDraft(e.detail));
});
```

Publishing the draft from the composer removes it. A draft and the post queued from it share
their photos: removing an item keeps the files another item uses.

## Timed posts

The composer's `schedule` attribute adds "Publish at" (a date and time; empty for now). The post
is signed now and queued with `sendAt` (`queuePost(outbox, formData, pubkey, publish, { sendAt })` in `@nostr-post/posts`):
many relays refuse events dated in the future, so it keeps the signing date. The runner sends it
at its time while the app is open; when the app was closed then, it's sent when it opens and the
queue marks it late (`isLate`). "Send now" sends it before its time. Signing at the time itself
(a NIP-46 remote signer, a server) is #122.

## Sign later

Without a Blossom server (e.g. nostr.build, which chooses the file's URL), the post can't be
signed before the upload. plugin-media then gives the photo a placeholder URL
(`pending:<sha256>.<ext>`) and signs nothing; the composer queues the form unsigned: a
`signLater` item whose `draft` holds the form, the manifest, the composer's options
(`publish`) and relays. When it runs, the outbox uploads the files (the upload job returns each
URL, kept as `uploadedUrl`), then the `sign` job (`signQueuedPost` of `@nostr-post/posts`, registered by
`@nostr-post/web` with its plugin autoload) puts the URLs in the form (`withUploadedUrls`), builds the post as the
composer would, plugins' publish hooks included, and signs it: the signer is asked then, and
must be the item's author. Then the events are sent. If signing fails, the uploaded files stay
uploaded and a retry signs again.
