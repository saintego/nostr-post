# ADR-0014: No secrets in manifests

- **Status:** Accepted (code not built yet)
- **Date:** 2026-12-07
- **Issues:** #557, #474

## Context
Manifests are public data, and held or installed ones are copied (cloned dashboards, nsites, republished versions, #561). The venue plugin's settings accept a `googleApiKey`.

## Decision
A manifest never holds a secret. It names what it needs ("a Google Places key"); the value lives in the app's config, the user's settings or a group's admin store (#543).

## Consequences
`googleApiKey` is removed from the venue plugin's settings (#474).
