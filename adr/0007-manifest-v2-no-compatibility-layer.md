# ADR-0007: Manifest v2 without a compatibility layer

- **Status:** Accepted (code not built yet); "updated in place" superseded by ADR-0018
- **Date:** 2026-12-08
- **Issues:** #219, #557

## Context
The manifest format grew by additions (MANIFEST.md, 575 lines). Manifest v2 revises it once (#557) and ships as v1 of the renamed toolkit. Keeping readers for both formats would carry the old format's keys and fallbacks forever. The v1 manifests with posts on Nostr are few and ours: WorldTrip's venue entity, venue review, gig and band wiki page manifests.

## Decision
- Readers read the v2 format only; there is no runtime `migrateManifest`.
- The v1 manifests in use are **updated in place**: same address, new content in the v2 format, converted once by a script.
- Their fields keep the same tags, so posts already on Nostr keep the same functionality.
- Moving a manifest to the v2 format is not a breaking change of that manifest: it keeps its id. A breaking change of a manifest's fields still gets a new id (`venue-entity-v2`).

## Consequences
- Before release, every v1 manifest in use is converted and its posts are compared, post by post, under the old and the updated manifest (#219, "Validation against real posts"). Every difference is fixed or accepted explicitly.
- MANIFEST.md gets a "changes from v1" section from #219's checklist.
- Apps built on v1 manifests outside our repos (none known) would have to update.
