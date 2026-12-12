/** Styles of <str-post-storage> (colors from the --str-* tokens, light and dark) */

import { css } from 'lit';

export const storageStyles = css`
  :host {
    display: block;
    font-size: var(--str-text-md);
    color: var(--str-color-on-surface);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--str-space-2);
    padding-inline: 0;
  }
  .label {
    flex: 1;
  }
  .amount,
  .note {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
  }
  .summary {
    display: flex;
    flex-direction: column;
    gap: var(--str-space-2);
    margin-bottom: var(--str-space-3);
  }
  .confirm,
  .full {
    flex-basis: 100%;
  }
  .limit {
    display: flex;
    align-items: center;
    gap: var(--str-space-1);
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
  }
  .limit input {
    width: 5rem;
  }
`;
