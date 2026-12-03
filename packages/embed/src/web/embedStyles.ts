/** Styles of <nostr-post-embed> (from the --np-* tokens, light and dark) */

import { css } from 'lit';

export const embedStyles = css`
  :host {
    display: block;
    color: var(--np-color-on-surface);
  }
  .body,
  .group {
    display: grid;
    gap: var(--np-space-3);
  }
  .group {
    border: none;
    margin: 0;
    padding: 0;
  }
  pre {
    margin: 0;
    padding: var(--np-space-3);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: var(--np-font-family-mono);
    font-size: var(--np-text-sm);
    background: var(--np-color-surface-container-low);
    border-radius: var(--np-radius-xs);
  }
  .url {
    overflow-wrap: anywhere;
    color: var(--np-color-primary);
  }
`;
