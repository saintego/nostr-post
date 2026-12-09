# ADR-0013: Posts name their manifest; a `client` tag names the app

- **Status:** Accepted (`client` tag not built yet)
- **Date:** 2026-12-08
- **Issues:** #622

## Context
NIP-89 finds app handlers by event kind only (`k` tags); nothing narrows a handler to a manifest. Kind 30078 is generic app data (NIP-78), so a handler for it would claim every app's data. Manifests are what let any app using our library, or a compatible one, show the same posts (several map or gig sites showing the same extended data).

## Decision
- Posts already name their manifest: the label (`["L", "nostr-post"]`, `["l", "<manifest id>", "nostr-post"]`) and, when it's published, its address (`["a", "30078:<pubkey>:nostr-post:<id>"]`). Nothing new is needed on posts for interoperability.
- Published posts get a **`client` tag** (NIP-89) pointing at the handler of the app that published them, so other clients can open the post in a view that shows it properly. A user setting turns it off (the tag shows which app the user uses).
- Our apps publish handlers (kind 31990) for kinds few apps show: wiki pages (30818, 30819).

## Consequences
A convention for handlers to list the manifests they show is left for later (low priority), only if the `client` tag isn't enough.
