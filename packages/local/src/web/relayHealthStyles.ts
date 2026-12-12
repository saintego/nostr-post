/** Styles of <str-post-relay-health> (colors from the --str-* tokens, light and dark) */

import { css } from 'lit';

export const relayHealthStyles = css`
  :host {
    display: block;
    font-size: var(--str-text-md);
    color: var(--str-color-on-surface);
  }
  .relay {
    display: flex;
    flex-direction: column;
    gap: var(--str-space-2);
    margin-bottom: var(--str-space-2);
  }
  .status {
    justify-content: space-between;
    margin-bottom: var(--str-space-2);
  }
  .note {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
  }
  .optional {
    display: flex;
    flex-direction: column;
    gap: var(--str-space-1);
  }
  label {
    display: flex;
    gap: var(--str-space-2);
    align-items: center;
  }
`;
