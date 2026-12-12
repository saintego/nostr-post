/**
 * @stufftr/ui - The snackbar primitive as CSS: `str-snackbar`, a short message at the bottom of
 * the screen with an action or two (Material 3's snackbar): "A new version is available · Reload".
 * Inverse colors, so it stands out on any page; part of the primitives (`primitivesCss`).
 */

import { strClass } from './names';

const c = strClass;

export const snackbarRules = (): string => `
.${c.snackbar} {
  position: fixed;
  inset-inline: var(--str-space-4);
  inset-block-end: var(--str-space-4);
  z-index: 1000;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--str-space-2) var(--str-space-3);
  max-width: 36rem;
  margin-inline: auto;
  padding: var(--str-space-2) var(--str-space-2) var(--str-space-2) var(--str-space-4);
  border-radius: var(--str-radius-sm);
  background: var(--str-color-inverse-surface);
  color: var(--str-color-inverse-on-surface);
  box-shadow: var(--str-elevation-3);
  font-size: var(--str-text-sm);
}
.${c.snackbar} > :first-child {
  flex: 1 1 12rem;
}
.${c.snackbar} .${c.button} {
  color: var(--str-color-inverse-on-surface);
  border-color: color-mix(in srgb, var(--str-color-inverse-on-surface) 40%, transparent);
  background: transparent;
}
.${c.snackbar} .${c.button}.str-filled {
  background: var(--str-color-inverse-on-surface);
  color: var(--str-color-inverse-surface);
}
`;
