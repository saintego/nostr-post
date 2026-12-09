# ADR-0009: What an "action" is

- **Status:** Accepted (code not built yet)
- **Date:** 2026-12-08
- **Issues:** #559, #598, #618

## Context
Manifest v2 declares behaviour next to the data (#598): AI fill, creating a venue page, zap, like, follow, later the machine, bridges and APIs. applesauce, the likely base library (#618), calls an action a function in code that reads the event store, builds and signs events and publishes them (`FollowUser(pubkey)`).

## Decision
- **"Action" means the same as in applesauce:** an operation that may produce events. Some produce none (AI fill fills a draft).
- What a manifest or a dashboard declares is the action's **id, its settings, and where it's offered** (a button, a menu, after publishing).
- Zap (#124), like (#609), follow (#617), the machine, bridges and AI fill are one sort of plugin (#559).

## Consequences
- A declared action may run a base library's action to do its work.
- The action interface stays open to later sorts; the rest of the plugin interface is decided in #559.
