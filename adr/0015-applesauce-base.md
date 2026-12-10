# ADR-0015: applesauce as the Nostr base library

- **Status:** Accepted (code not moved yet; step 1 is #644)
- **Date:** 2026-12-10
- **Issues:** #618, #644, #599

## Context
Our relay layer (pool, fetch, profiles, NIP-65, cache) is our own and small (3.7 KB gzip), but lacks the outbox model, counts, negentropy and reconnection, and every NIP we add needs its own builders and readers. applesauce is already in our tree: `marmot-ts` depends on `applesauce-core` and `applesauce-common`, and Concord comes through `@applesauce/concord` (#539).

Compared (2026-12-10; git history of the last 12 months, npm, bundles measured with esbuild, gzip):
- **applesauce:** 2,595 commits, weekly releases, OpenSats long-term grant, MIT. Covers the outbox model, NIP-45, NIP-77, NIP-85, NIP-89, NIP-88, NIP-29, NIP-47, zaps, mutes, bookmarks, relay liveness. Store, pool and loaders ~56 KB more than ours. One main author.
- **NDK:** no commits since 2026-04-05, no release since 2026-02-23; 116 KB; one core class with EventEmitter.
- **welshman:** tied to Svelte at the app layer; `nostr-wasm` (~290 KB raw); main repo off GitHub.
- **Nostrify:** Deno/JSR first, zod (see ADR-0008); 139 KB; no commits since 2026-09-02.

## Decision
- applesauce is the base for relays, the event store, loading, and the builders and readers of event kinds; nostr-tools stays for crypto and NIP-46.
- Imported by file subpath, never by package root; exact versions pinned.
- Its classes and RxJS are its code; our functions wrap them where our API needs it (ADR-0002). Observables are values.
- No minimal relay core of our own next to it: chunks are split instead, so a page that only shows posts loads only the relay part.

## Consequences
- Migration in three steps (#618): the relay pool first, behind our functions (#644); the store and cache with the v2 work on `local`; helpers, factories and loaders as each part is rewritten for Manifest v2.
- Bundle size grows; browsers partition caches by site, so embeds on other sites pay it each time. Measured in #644; revisited only if the numbers show a problem.
- Fast-moving dependency (major version 7, 45 releases in 2026) with one main author: pinned versions and our wrapper layer contain breaking releases.
- Manifests, domains, private spaces, quorum publishing, dry run, read sources and nsite stay ours.
