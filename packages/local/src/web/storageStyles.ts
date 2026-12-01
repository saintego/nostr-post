/** Styles of <nostr-post-storage> (colors from the --np-* tokens, light and dark) */

import { css } from 'lit';

export const storageStyles = css`
  :host {
    display: block;
    font-size: var(--np-text-md);
    color: var(--np-color-on-surface);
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
    gap: var(--np-space-2);
    padding-inline: 0;
  }
  .label {
    flex: 1;
  }
  .amount,
  .note {
    font-size: var(--np-text-sm);
    color: var(--np-color-on-surface-variant);
  }
  .summary {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-2);
    margin-bottom: var(--np-space-3);
  }
  .confirm,
  .full {
    flex-basis: 100%;
  }
  .limit {
    display: flex;
    align-items: center;
    gap: var(--np-space-1);
    font-size: var(--np-text-sm);
    color: var(--np-color-on-surface-variant);
  }
  .limit input {
    width: 5rem;
  }
`;
