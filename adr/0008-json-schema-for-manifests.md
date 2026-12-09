# ADR-0008: JSON Schema for value contracts and the manifest manifest

- **Status:** Accepted (code not built yet)
- **Date:** 2026-12-08
- **Issues:** #615 (closed), #557, #559, #560

## Context
Manifests are checked by our own code (`fieldTypeValidation.ts`). #615 proposed zod schemas. Manifests live on Nostr and should be readable by apps in any language; AI tools and form libraries (JSON Forms, RJSF) already read JSON Schema, and `formJsonSchema` produces it today.

## Decision
- A field's value contract (type, enum, min/max, required) is written as **JSON Schema** inside the manifest.
- The manifest manifest (#560) is a **JSON Schema meta-schema plus our own keys** (`mapTo` and the like have no standard equivalent).
- Plugins describe their settings in JSON Schema (#559); the manifest manifest merges those parts.
- Manifests are checked by a tested JSON Schema validator, not our own validation code.
- **Not zod:** it's a TypeScript library, not a data format, so a zod schema can't be published on Nostr or read by an app in another language.

## Consequences
- Open: which validator, its size (not measured), and whether it lives in the manifest package or an optional entry (#557).
- Checking events read from relays (profiles, relay lists) comes from the base library (#618), not from zod.
