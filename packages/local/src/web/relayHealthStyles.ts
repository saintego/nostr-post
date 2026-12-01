/** Styles of <nostr-post-relay-health> (colors from the --np-* tokens, light and dark) */

import { css } from 'lit';

export const relayHealthStyles = css`
  :host {
    display: block;
    font-size: var(--np-text-md);
    color: var(--np-color-on-surface);
  }
  .relay {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-2);
    margin-bottom: var(--np-space-2);
  }
  .status {
    justify-content: space-between;
    margin-bottom: var(--np-space-2);
  }
  .note {
    font-size: var(--np-text-sm);
    color: var(--np-color-on-surface-variant);
  }
  .optional {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-1);
  }
  label {
    display: flex;
    gap: var(--np-space-2);
    align-items: center;
  }
`;
