# ADR-0010: Data names components by registry id

- **Status:** Accepted (code not built yet)
- **Date:** 2026-12-08
- **Issues:** #611, #458, #559

## Context
Dashboard manifests (#458) list components and their attributes, and live on Nostr for many pages to use. Element tags (`nostr-chat`, `np-…`) change with the element prefix (#611) and the rename, and can clash between libraries.

## Decision
Data names a component by the **id its package registers**, the way a field names its `uiPlugin` today, never by element tag. Each page shows the element registered under that id. An unknown id shows a fallback until its package is loaded, as a field with an unknown plugin shows its raw value.

## Consequences
The element prefix can change without breaking published manifests. Registry ids are public API: renaming one is a breaking change.
