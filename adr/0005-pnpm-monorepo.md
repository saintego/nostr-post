# ADR-0005: pnpm workspaces monorepo

- **Status:** Accepted
- **Date:** before 2025-02-27 (DEVELOPMENT_GUIDE.md, "Key Design Decisions")

## Decision
All packages live in one repository as pnpm workspaces; sibling packages depend on each other with `workspace:*`.

## Consequences
Packages are versioned and published from one repo. The package split and rename (ADR-0011) keep this layout.
