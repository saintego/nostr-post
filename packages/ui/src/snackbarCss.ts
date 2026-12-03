/**
 * @nostr-post/ui - The snackbar primitive as CSS: `np-snackbar`, a short message at the bottom of
 * the screen with an action or two (Material 3's snackbar): "A new version is available · Reload".
 * Inverse colors, so it stands out on any page; part of the primitives (`primitivesCss`).
 */

import { npClass } from './names';

const c = npClass;

export const snackbarRules = (): string => `
.${c.snackbar} {
  position: fixed;
  inset-inline: var(--np-space-4);
  inset-block-end: var(--np-space-4);
  z-index: 1000;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--np-space-2) var(--np-space-3);
  max-width: 36rem;
  margin-inline: auto;
  padding: var(--np-space-2) var(--np-space-2) var(--np-space-2) var(--np-space-4);
  border-radius: var(--np-radius-sm);
  background: var(--np-color-inverse-surface);
  color: var(--np-color-inverse-on-surface);
  box-shadow: var(--np-elevation-3);
  font-size: var(--np-text-sm);
}
.${c.snackbar} > :first-child {
  flex: 1 1 12rem;
}
.${c.snackbar} .${c.button} {
  color: var(--np-color-inverse-on-surface);
  border-color: color-mix(in srgb, var(--np-color-inverse-on-surface) 40%, transparent);
  background: transparent;
}
.${c.snackbar} .${c.button}.np-filled {
  background: var(--np-color-inverse-on-surface);
  color: var(--np-color-inverse-surface);
}
`;
