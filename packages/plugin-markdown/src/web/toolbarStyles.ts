/** Styles of <str-markdown-toolbar> */

import { css } from 'lit';

export const markdownToolbarStyles = css`
  :host {
    display: block;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--str-space-1);
  }
  .sep {
    width: 1px;
    height: 1.25em;
    margin: 0 var(--str-space-1);
    background: var(--str-color-outline-variant);
  }
  .str-icon-button {
    grid-auto-flow: column;
  }
  /* Heading levels share an icon: their number beside it */
  .level {
    font-size: var(--str-text-xs);
    font-weight: 700;
  }
`;
