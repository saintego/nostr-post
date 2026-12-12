# ADR-0018: v2 manifests are published under the `stufftr` namespace; v1 events stay as they are

- **Status:** Accepted (code not built yet)
- **Date:** 2026-12-12
- **Supersedes:** the "updated in place" part of ADR-0007; its other points stand
- **Issues:** #652, #648, #658, #219

## Context
ADR-0007 has the v1 manifests in use updated in place: same address, v2 content. Since then the toolkit was renamed (#648): new manifests get the d-tag `stufftr:<id>`, and lookups ask for `stufftr:<id>` and `nostr-post:<id>` in one filter and take the newer event. Sites still on the old bundle (the frozen copy at `saintego.github.io/nostr-post/`, e.g. WorldTrip until it switches) read only the `nostr-post:<id>` event, and only in the v1 format: v2 content at that address would break them.

## Decision
- The conversion (#652) publishes each v1 manifest in use in the v2 format **under `stufftr:<id>`**: same author, same id.
- The `nostr-post:<id>` event stays **as it is, in v1**, for the old bundle. It isn't edited again: the lookup takes the newer of the two, so a later edit of the old event would win over the v2 one.
- Posts keep their `a` tags: old posts name `…:nostr-post:<id>`, the lookup finds the v2 event by the same id. New posts name `…:stufftr:<id>`.
- Readers still read only the v2 format (ADR-0007): the old event matters only to the old bundle.

## Consequences
- The validation against real posts (#219 step 7) compares v1 (the old event) with v2 (the new one), as before.
- When the old namespace isn't read anymore (#658), old posts' `a` tags no longer resolve by themselves: they rely on the label and on the `stufftr:<id>` event having the same id.
- The old events can be deleted (NIP-09) once no site uses the old bundle.
