/** Styles of <nostr-post-install> (tokens only) */

import { css } from 'lit';

export const installStyles = css`
  :host {
    display: inline-block;
  }
  :host([hidden]) {
    display: none;
  }
  ol {
    margin: 0;
    padding-inline-start: var(--np-space-5);
    display: flex;
    flex-direction: column;
    gap: var(--np-space-2);
    font-size: var(--np-text-md);
    color: var(--np-color-on-surface);
  }
`;
