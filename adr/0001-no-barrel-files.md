# ADR-0001: No barrel files

- **Status:** Accepted
- **Date:** before 2025-02-27 (DEVELOPMENT_GUIDE.md, "Key Design Decisions")

## Context
Re-export files (`export * from …`) make bundlers keep more code than an app uses and hide where things come from.

## Decision
No barrel files inside a package. Public modules are exposed through explicit subpath exports in `package.json` (`"./types"`, `"./web"`, …). Each package's `src/index.ts` is its main entry and adds public API as explicit named exports, never `export *`.

## Consequences
Better tree-shaking; imports name the module they need. Rules in AGENTS.md ("Exports").
