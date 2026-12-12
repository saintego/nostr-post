/** Styles of <str-post-embed> (from the --str-* tokens, light and dark) */

import { css } from 'lit';

export const embedStyles = css`
  :host {
    display: block;
    color: var(--str-color-on-surface);
  }
  .body,
  .group {
    display: grid;
    gap: var(--str-space-3);
  }
  .group {
    border: none;
    margin: 0;
    padding: 0;
  }
  pre {
    margin: 0;
    padding: var(--str-space-3);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: var(--str-font-family-mono);
    font-size: var(--str-text-sm);
    background: var(--str-color-surface-container-low);
    border-radius: var(--str-radius-xs);
  }
  .url {
    overflow-wrap: anywhere;
    color: var(--str-color-primary);
  }
`;
