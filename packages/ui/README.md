# @nostr-post/ui

The visual language of nostr-post: Material 3 style design tokens and shared UI primitives,
used by every component (`@nostr-post/web`, the domain packages, the field plugins' `/web`
entries) and by apps. Pages customize it on three levels: tokens, `::part()`, and full style
overrides.

No UI library dependency: the main entry has no dependencies at all, `/web` needs only Lit.

| Entry | Contents |
|---|---|
| `@nostr-post/ui` | Tokens as data and as CSS, the primitives as CSS, class and part names, the style overrides registry, color scheme choice. No Lit, React or DOM. |
| `@nostr-post/ui/web` | Lit styles for shadow DOM (`npStyles`), `NpElement` (the components' base class), `installTokens`, `followColorScheme`, `setSignerColorScheme`. |
| `@nostr-post/ui/web/dialog` | `<np-dialog>`: a modal dialog with a title, Close and its content. |
| `@nostr-post/ui/web/lightbox` | `<np-lightbox>`: photos and videos large, one at a time, with previous and next. |
| `@nostr-post/ui/web/event-data` | `<np-event-data>`: an event's data: `.facts` (`{ label, value, code?, copy? }`), `.tags`, `.json`, `.signature`. |
| `@nostr-post/ui/web/copy` | `<np-copy>`: a button that copies text and says so; `copyText(text)`. |
| `@nostr-post/ui/web/dialog-button` | `<np-dialog-button>`: a button that opens its children in a dialog. |
| `@nostr-post/ui/web/menu-button` | `<np-menu-button>`: a ⋯ button that opens a menu of its children. |
| `@nostr-post/ui/web/account-switcher` | `<np-account-switcher>`: the active account, and a list to switch between them. |
| `@nostr-post/ui/tokens.css` | The tokens, for any page. |
| `@nostr-post/ui/ui.css` | Tokens and primitives, for apps and plain HTML. |

Other UI targets (a React entry, React Native, another UI library) can build on the main entry:
the tokens are data (`resolveTokens`), not only CSS.

### Pinned stylesheets

The Pages site serves the latest `ui.css` and `tokens.css` at its root
(`https://saintego.github.io/nostr-post/ui.css`), and each release at `/ui/<version>/` with
`SHA256SUMS` (for `sha256sum -c`) and `integrity.json` (the SRI hashes for `<link integrity>`). A
release never changes, so a page or another repo can pin it:

```html
<link
  rel="stylesheet"
  href="https://saintego.github.io/nostr-post/ui/0.1.0/ui.css"
  integrity="sha384-U3qaZCw2hGtXjlNyEnIVrYL4Xi94O6W13jh25q+Z3dU9R5Rgi1jcRUAupr9jH43K"
  crossorigin="anonymous"
/>
```

```bash
curl -fsSLO https://saintego.github.io/nostr-post/ui/0.1.0/ui.css
curl -fsSLO https://saintego.github.io/nostr-post/ui/0.1.0/tokens.css
curl -fsSL https://saintego.github.io/nostr-post/ui/0.1.0/SHA256SUMS | sha256sum -c
```

The releases are committed in `packages/ui/releases/<version>/`. To release changed styles, bump
the version in `packages/ui/package.json` and run `pnpm ui:release` (it refuses to change a
released version); `pnpm test` checks every release against its sums.

## Tokens

All tokens are CSS custom properties named `--np-*`. They sit in the cascade layer `np.tokens`,
so a page's own (unlayered) CSS always wins, wherever it is loaded. The components install them
into the document when they connect; apps may load `tokens.css` or `ui.css` themselves.

```css
/* Brand: a few tokens restyle every component */
:root {
  --np-color-primary: #0b57d0;
  --np-font-size: 15px;
  --np-radius: 12px;
}

/* The dark theme has its own values */
.dark {
  --np-color-primary: #a8c7fa;
}
```

### Color roles

`--np-color-<role>`, light values on `:root`, dark values under `.dark` (a `dark` class on any
ancestor, as before):

- **Accents**: `primary`, `secondary`, `tertiary`, `error`, `success`, `warning`, `info`, each
  with `on-<accent>` (text on it). `<accent>-container` and `on-<accent>-container` are derived
  from the accent (`color-mix`), so setting `--np-color-primary` also changes its container.
- **Surfaces**: `surface`, `surface-container-lowest`, `-low`, `surface-container`, `-high`,
  `-highest`, `on-surface`, `on-surface-variant`, `inverse-surface`, `inverse-on-surface`.
- **Lines**: `outline`, `outline-variant`.
- **Others**: `rating` (stars), `scrim`, `on-scrim` (text on images), `shadow`.

### Type, shape, spacing, motion

| Input | Default | Derived |
|---|---|---|
| `--np-font-size` | `14px` | `--np-text-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-2xl` (11, 12, 14, 16, 18, 24px) |
| `--np-font-family`, `--np-font-family-mono`, `--np-line-height` | system fonts, `1.5` | |
| `--np-radius` | `8px` | `--np-radius-xs`, `-sm`, `-md`, `-lg` (4, 8, 12, 16px), `--np-radius-full` |
| `--np-space` | `4px` | `--np-space-1` … `-6`, `-8` (multiples) |
| | | `--np-elevation-1`, `-2`, `-3`, `--np-focus-ring`, `--np-motion-duration`, `--np-motion-easing` |

Derived tokens are computed where they are declared: on `:root`, on `.dark`, and on any element
with the class `np-theme`. To theme only a part of the page, set the inputs on a container with
`class="np-theme"`.

### Tokens as data

```ts
import { resolveTokens, overridesCss, tokensCss, uiCss } from '@nostr-post/ui';

const dark = resolveTokens('dark', { color: { primary: '#a8c7fa' }, fontSize: 16 });
dark.color['primary-container']; // a hex value, mixed like the CSS does
dark.text.lg; // 18 (px)

overridesCss({ color: { primary: '#0b57d0' }, radius: 12 });
// ':root {\n  --np-color-primary: #0b57d0;\n  --np-radius: 12px;\n}\n'
```

`colorTokens`, `typeScale`, `radiusScale`, `spaceScale`, `elevationTokens` and `motionTokens`
are the raw data; `tokensCss()` and `uiCss()` the generated stylesheets.

## Primitives

The shared building blocks, styled only through `np-` classes (never bare elements), in the
cascade layer `np.primitives`. Modifiers are extra classes.

| Primitive | Classes |
|---|---|
| Button | `np-button` (outlined) + `np-filled`, `np-tonal`, `np-outlined`, `np-text`, `np-danger`, `np-small`; `np-icon-button` (+ `np-filled`) with an `np-icon` |
| Text field | `np-field` (wrapper), `np-label` (+ `np-required`), `np-input` (input, textarea, select with its own arrow; `aria-invalid` or `np-invalid`), `np-hint`, `np-field-error`, `np-checkbox` |
| Chip, badge | `np-chip` (+ `np-selected` or `aria-pressed`), `np-badge` + `np-primary`, `np-success`, `np-warning`, `np-error`, `np-info`, `np-tertiary` |
| Containers | `np-card` (+ `np-outlined`, `np-elevated`; a header row: `np-card-header` with `np-card-icon`, `np-card-title`, `np-card-subtitle`), `np-list`, `np-list-item`, `np-divider` |
| Dialog, menu | `np-dialog` (on `<dialog>`), `np-dialog-header`, `np-dialog-title`, `np-dialog-body`, `np-dialog-actions`; `np-menu`, `np-menu-item` |
| Choice | `np-segmented` + `np-segment`, `np-tabs` + `np-tab` (selected: `aria-pressed`, `aria-selected` or `np-selected`) |
| Messages | `np-message` + `np-error`, `np-success`, `np-warning`, `np-info`; `np-empty`, `np-loading`, `np-progress`; `np-snackbar` (a short message at the bottom of the screen, with its actions) |
| Others | `np-app` (page background and text), `np-headline`, `np-title`, `np-avatar`, `np-toolbar`, `np-spacer` |

The class names are also data: `npClass` and `npModifier`.

**Icons.** `npIcons` (main entry) are SVG paths of [Material Symbols](https://fonts.google.com/icons)
(Outlined, weight 400, Apache 2.0) on their grid (`NP_ICON_VIEW_BOX`, `0 -960 960 960`), drawn in
`currentColor`: `add`,
`send`, `close`, `bold`, `italic`, `strike`, `code`, `heading`, `quote`, `list`, `numbered`, `link`,
`rule`, `image`, `file`, `upload`, `camera`, `more`, `format`, `location`, `date`, `star`, `place`, `tag`,
`payment`. `pnpm icons` writes them from the
`@material-symbols/svg-400` package: a new icon is a name added in `scripts/icons.mjs`. `iconSvg(name)` gives the markup, `icon(name)`
of `/web` a Lit template (`iconOrText(value)`: the icon if `value` names one, else the text, e.g. an emoji); both have the class `np-icon` (1.25em, follows the font size) and are
hidden from screen readers, so the button around one needs a name (`aria-label`). A filled round
button: `np-icon-button np-filled`.

```html
<link rel="stylesheet" href="https://unpkg.com/@nostr-post/ui/dist/ui.css" />
<button class="np-button np-filled">Publish</button>
<div class="np-message np-error">Couldn't reach the relays</div>
```

## Parts

Components expose their key elements as parts with the same names everywhere, so one
`::part()` rule styles them all (`npPart`):

`container`, `card`, `header`, `title`, `content`, `footer`, `actions`, `button`, `primary` (the
main action, next to `button`), `input`, `label`, `hint`, `error`, `chip`, `badge`, `dialog`,
`menu`, `avatar`, `media`.

```css
nostr-post-view::part(card) {
  border-left: 4px solid var(--np-color-primary);
}
nostr-post-composer::part(primary) {
  text-transform: uppercase;
}
```

A component inside another forwards the parts (`exportparts=${npExportParts}`), so a rule on
`nostr-calendar-event` reaches the post view inside it.

## Style overrides

The "go crazy" level: add CSS to a component, or replace all its styles, by tag name or `'*'`
for every component. It also applies to components already on the page.

```ts
import { clearStyles, registerStyles, unstyled } from '@nostr-post/ui';

// Added after the component's own styles
const remove = registerStyles('nostr-post-composer', '.np-button { letter-spacing: 0.05em; }');

// Replace everything: start from the component's bare HTML
registerStyles('*', myDesignSystemCss, { mode: 'replace' });
unstyled('nostr-post-feed'); // no styles at all

remove(); // undo one entry
clearStyles(); // undo all
```

## Color scheme

```ts
import { type ColorScheme, parseColorScheme } from '@nostr-post/ui';
import { followColorScheme } from '@nostr-post/ui/web';

const stop = followColorScheme(parseColorScheme(localStorage.getItem('theme'))); // 'system' follows the OS
```

`followColorScheme(scheme, target = document.documentElement)` puts the `dark` class on the target
and, for `'system'`, keeps following `prefers-color-scheme`. `isDarkScheme` is the pure decision.

With nostr-shard-signer on the page, its sign-in widget follows the scheme too. If its script loads
after `followColorScheme` ran, call `setSignerColorScheme(scheme)` once it has loaded.

## `/web`: building a component

```ts
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { css, html } from 'lit';
import { customElement } from 'lit/decorators.js';

@customElement('my-field-input')
export class MyFieldInput extends NpElement {
  static override styles = [...npStyles, css`.row { display: flex; gap: var(--np-space-2); }`];

  override render() {
    return html`<div class="row">
      <input class="np-input" part="input" />
      <button class="np-button np-filled" part="button primary">Add</button>
    </div>`;
  }
}
```

- `npStyles`: host defaults (font, color, box sizing) and the primitives, first in `styles`.
- `NpElement`: a `LitElement` that installs the tokens and applies `registerStyles` overrides.
- `installTokens(document)`: put the tokens into a document early (components do it when they
  connect).

## Shared components

Generic Lit components that more than one place needs (see AGENTS.md). Each takes plain data,
has its text in a messages object with English defaults (`messages` property) and its own
subpath, so importing `/web` doesn't load them.

### `<np-dialog>` (`@nostr-post/ui/web/dialog`)

```ts
import '@nostr-post/ui/web/dialog';

html`<np-dialog heading="Raw data" .messages=${{ close: 'Zavřít' }} @close=${onClose}>
  ${content}
</np-dialog>`;
```

- `heading`: the title; the children are its content.
- Opens with the `open` property or attribute (render it with `open` to show it while it's in
  the template) or `showModal()`; closes on Close, Escape and `close()`. `backdrop-close` also
  closes it on a click outside (a press that began inside, e.g. selecting text, doesn't count).
- Fires `close` when it closes.
- Parts: `dialog`, `header`, `button`. Size it with `np-dialog::part(dialog) { width: … }`.
- Messages (`DialogMessages`): `close`.

### `<np-lightbox>` (`@nostr-post/ui/web/lightbox`)

```ts
import '@nostr-post/ui/web/lightbox';
import type { LightboxSlide, NpLightbox } from '@nostr-post/ui/web/lightbox';

const slides: LightboxSlide[] = [{ url, media: 'image', alt }, { url: video, media: 'video', poster }];
html`<np-lightbox .slides=${slides}></np-lightbox>`;
lightbox.open(1);
```

- `.slides`: `{ url, media: 'image' | 'video', alt?, poster?, caption? }` (`caption`: text or a
  template under the photo, e.g. who posted it).
- `open(index)`, `close()`. Previous and next with buttons, arrow keys and swiping, wrapping
  around (`slideIndex(index, step, count)` in the main entry); "3 / 12"; full screen.
- Parts: `dialog`, `button`.
- Messages (`LightboxMessages`): `label`, `previous`, `next`, `position(current, count)`,
  `fullScreen`, `close`.

### `<np-copy>` (`@nostr-post/ui/web/copy`)

```ts
import '@nostr-post/ui/web/copy';

html`<np-copy .text=${address}></np-copy>`;
```

- `text`: what it copies; `label`: the button's text instead of "Copy".
- Says "Copied" (or "Couldn't copy" when the browser refuses) for a moment; fires `np-copied` with
  `{ ok }`. `copyText(text)` copies without the button (`Promise<boolean>`).
- Part: `button`.
- Messages (`CopyMessages`): `copy`, `copied`, `failed`.

### `<np-dialog-button>` (`@nostr-post/ui/web/dialog-button`)

```html
<np-dialog-button label="♥ Support" heading="Support us">
  <nostr-post-address address="30078:<pubkey>:nostr-post-support"></nostr-post-address>
</np-dialog-button>
```

- `label`: the button's text; `heading`: the dialog's title (default: the label); `variant`: the
  button's look (`tonal` default, `filled`, `outlined`, `text`).
- The children are its content. They are in the page from the start, hidden while it's closed.
- `open()`, `close()`; fires `np-open` and `close`.
- Parts: `button`, `dialog`, `header`.

### `<np-menu-button>` (`@nostr-post/ui/web/menu-button`)

```ts
html`<np-menu-button>
  <button class="np-menu-item" role="menuitem" @click=${copy}>Copy link</button>
  <a class="np-menu-item" role="menuitem" href=${url}>Open</a>
</np-menu-button>`;
```

- A ⋯ button; its children (`np-menu-item` buttons or links, styled where they are written) are
  the menu.
- It opens under the button, placed against the window, so a card or scrolling box around it
  doesn't cut it off.
- It closes on a choice, a click elsewhere, Escape, scrolling and resizing.
- `label`: the button's accessible name (default "More"); `icon`: its character (default ⋯), or an
  element in the `icon` slot (`<span slot="icon">${icon('add')}</span>`).
- Parts: `button`, `menu`.
- Messages (`MenuButtonMessages`): `more`.

### `<np-drop-zone>` (`@nostr-post/ui/web/drop-zone`)

```ts
html`<np-drop-zone label="Choose photos or videos" hint="or drop them here" accept="image/*,video/*"
  multiple @files=${(e) => upload(e.detail)}></np-drop-zone>`;
```

- Where files are chosen or dropped: a Choose button (`label`) and a `hint` in a dashed area that
  takes dropped files. It opens the browser's file picker (`accept`, `multiple`) and fires `files`
  (detail: the files). `pick="none"`: the button fires `choose`, for a caller with its own picker.
- `disabled`. Its text comes from the caller (`label`, `hint`): it knows what the files are for.
- Parts: `button`.

### `<np-choice-list>` (`@nostr-post/ui/web/choice-list`)

```ts
html`<np-choice-list label="Photo quality" .options=${options} value="standard"
  hint="Photos are shrunk on your device" @change=${(e) => pick(e.detail)}></np-choice-list>`;
```

- One of a few options, each with what it means: `options` (`{ value, label, description? }`),
  `value`, `label` over them, `hint` under them, `disabled`. Fires `change` (detail: the value).

### `<np-account-switcher>` (`@nostr-post/ui/web/account-switcher`)

```ts
html`<np-account-switcher .accounts=${[{ id, name, picture, unread: 2 }]} active=${id}>
</np-account-switcher>`;
```

- The active account's picture; a click lists the accounts, with what is unread in each.
- Fires `account-select` and `account-remove` (`detail`: the id) and `account-add`. `no-edit` leaves
  adding and removing out.
- `accounts`: `{ id, name, picture?, detail?, unread? }`.
- Parts: `button`, `card`, `avatar`, `badge`.
