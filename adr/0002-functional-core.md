# ADR-0002: Functional core

- **Status:** Accepted
- **Date:** before 2025-02-27 (DEVELOPMENT_GUIDE.md, "Key Design Decisions")

## Context
Logic shared by many apps and UIs is easier to test, reuse and reason about without hidden state.

## Decision
Logic is pure functions over immutable data, returning `Result` values for expected failures instead of throwing. No classes holding mutable state. Exception: custom elements, which the Web Components standard only accepts as classes (Lit components); they stay thin, with logic in functions in other modules.

## Consequences
Libraries built on classes (e.g. a base library's client) are wrapped in a functional API. Rules in AGENTS.md ("Style").
