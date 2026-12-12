# ADR-0017: `str-` prefix for elements, classes and tokens

- **Status:** Accepted
- **Date:** 2026-12-12
- **Issues:** #611, #648, #219

## Context
With the rename to stufftr (#219, #642), the old prefixes no longer fit. Small elements, the UI primitives' classes and the design tokens used `np-` (for nostr-post); page-level elements used the generic `nostr-` (`nostr-chat`, `nostr-post-view`), which other libraries use too: nostr-components and konemono both register `<nostr-profile>`, and a tag can be registered only once per page.

## Decision
One prefix, **`str-`**, for every custom element (`<str-post-view>`, `<str-chat>`, `<str-dialog>`), the primitives' classes (`str-button`, `str-input`) and the design tokens (`--str-color-primary`); part names follow the elements.

- Short, like other libraries' prefixes (`sl-`, `wa-`, `sp-`), so tags and tokens stay readable.
- Fits the `-str` family (sporestr, the zine), so components can be shared across them.
- Considered: `stufftr-` (unique, but long in every tag and token) and keeping `np-` (it stood for nostr-post).

## Consequences
- Tags, classes and tokens all change at once (#648); pages and apps using the old ones need to switch. Published data isn't affected: data names components by registry id, not by tag (ADR-0010).
- TypeScript names that carried the prefix follow it (`StrElement`, `strStyles`).
- The signer vendors `@stufftr/ui` and switches when it re-vendors.
