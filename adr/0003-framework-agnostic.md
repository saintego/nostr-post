# ADR-0003: Framework agnostic core and plugins

- **Status:** Accepted
- **Date:** before 2025-02-27 (DEVELOPMENT_GUIDE.md, "Key Design Decisions")

## Context
The packages serve Lit, React and plain HTML apps, later React Native.

## Decision
`@nostr-post/core` has zero dependencies; core and plugin logic never depend on React, Lit or the DOM. A package's main entry is framework-free; `/web` and `/react` build on it; logic that needs the browser but not a UI framework goes to `/browser`.

## Consequences
An app can build its own UI on the main entries. Rules in AGENTS.md ("Dependencies", "Package tiers").
