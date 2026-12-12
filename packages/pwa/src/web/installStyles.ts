/** Styles of <str-post-install> (tokens only) */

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
    padding-inline-start: var(--str-space-5);
    display: flex;
    flex-direction: column;
    gap: var(--str-space-2);
    font-size: var(--str-text-md);
    color: var(--str-color-on-surface);
  }
`;
