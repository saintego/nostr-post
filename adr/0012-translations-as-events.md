# ADR-0012: Translations are their own events

- **Status:** Accepted
- **Date:** 2026-12-08
- **Issues:** #24, #471, #557

## Context
Manifests and posts are written in one language. Translating by adding keys to the manifest would grow every manifest and tie translations to its author.

## Decision
- A translation is **its own event** (#24: `d` = `{manifestId}:i18n:{locale}`), applied over the manifest's labels, placeholders and descriptions when shown, like an update. Nothing is added to the manifest.
- A manifest that `extends` another with translated labels (`venue-entity-v1-cs`) still works as a plain extension.

## Consequences
- Translations need stable ids for what they translate (fields, sections, links; enum options by `value`).
- Open in #24: how a translation names the manifest version it was made for. Library and trust choices are in #471.
