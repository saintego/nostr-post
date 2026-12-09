# ADR-0011: Split `core` into a manifest package and standard helpers

- **Status:** Accepted (code not built yet; with the rename)
- **Date:** 2026-12-09
- **Issues:** #219, #560, #618

## Context
`@nostr-post/core` mixes standard Nostr helpers (`nip19`, `nip33`, `nip50`, `nip73`, `blossom`, `imeta`, `geohash`, comments, note content, event updates) with our own manifest code (`manifest`, `manifestInheritance`, `manifestMappings`, `nip78`, `fieldTypeValidation`, `formJson`, `enumOptions`, `postRoles`, `coordinator`). `signer` also holds `manifest.ts` (finding a post's manifest). Apps without manifests (a plain social app, chat, a normal calendar) would use the helpers alone.

## Decision
With the rename, when package names change anyway:
- **A manifest package:** the format, merging, mapping to tags, validation (ADR-0008), storing manifests, and finding a post's manifest (moved out of `signer`). Posts, web, the plugins and the domains build on it.
- **Standard Nostr helpers** in a small package of their own, or replaced by the base library (#618) where it has them.
- **The format as a spec** apart from the code: a language-neutral document plus the JSON Schema meta-schema (#560), so other libraries and languages can read posts made with manifests; later perhaps a NIP draft.

## Consequences
- #618 is decided first, so the helpers move once.
- Open: the packages' names; a machine package next to them or in its own repo.
