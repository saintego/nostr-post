/** Styles of <np-markdown-toolbar> */

import { css } from 'lit';

export const markdownToolbarStyles = css`
  :host {
    display: block;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--np-space-1);
  }
  .sep {
    width: 1px;
    height: 1.25em;
    margin: 0 var(--np-space-1);
    background: var(--np-color-outline-variant);
  }
  .np-icon-button {
    grid-auto-flow: column;
  }
  /* Heading levels share an icon: their number beside it */
  .level {
    font-size: var(--np-text-xs);
    font-weight: 700;
  }
`;
