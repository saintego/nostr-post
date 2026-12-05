/**
 * @nostr-post/ui - The dialog primitives as CSS (`np-dialog` and its header, title, body and
 * actions); part of the primitives (`primitivesCss`).
 */

import { npClass } from './names';

const c = npClass;

export const dialogRules = (): string => `
.${c.dialog} {
  width: min(36rem, calc(100vw - 2 * var(--np-space-4)));
  max-height: calc(100vh - 2 * var(--np-space-8));
  padding: 0;
  border: 0;
  border-radius: var(--np-radius-lg);
  background: var(--np-color-surface-container-high);
  color: var(--np-color-on-surface);
  box-shadow: var(--np-elevation-3);
  font-family: var(--np-font-family);
  font-size: var(--np-text-md);
}
.${c.dialog}::backdrop {
  background: color-mix(in srgb, var(--np-color-scrim) 40%, transparent);
}
.${c.dialogHeader} {
  display: flex;
  align-items: center;
  gap: var(--np-space-2);
  padding: var(--np-space-4) var(--np-space-4) var(--np-space-2) var(--np-space-6);
}
.${c.dialogTitle} {
  flex: 1;
  margin: 0;
  font-size: var(--np-text-xl);
  font-weight: 500;
}
.${c.dialogBody} {
  padding: var(--np-space-2) var(--np-space-6);
  overflow: auto;
}
.${c.dialogActions} {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--np-space-2);
  padding: var(--np-space-4) var(--np-space-6) var(--np-space-5);
}
/* Their content isn't part of the page, also before the component has loaded */
:is(np-dialog, np-dialog-button):not(:defined) {
  display: none;
}
`;
