# ADR-0006: Small files

- **Status:** Accepted
- **Date:** before 2025-02-27 (DEVELOPMENT_GUIDE.md, "Key Design Decisions")

## Decision
Source files stay under 500 lines. A change that would push a file over splits it into focused modules first.

## Consequences
Files already over the limit are tracked in issues and don't grow. Rules in AGENTS.md ("Files").
