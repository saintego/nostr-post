/** Styles of <nostr-post-sync> (colors from the --np-* tokens, light and dark) */

import { css } from 'lit';

export const syncStyles = css`
  :host {
    display: block;
    font-size: var(--np-text-md);
    color: var(--np-color-on-surface);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-2);
  }
  .note {
    font-size: var(--np-text-sm);
    color: var(--np-color-on-surface-variant);
  }
  label {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-1);
  }
`;
