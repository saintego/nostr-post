/**
 * @stufftr/web - Styles of <str-dry-run-publish>
 */

import { css } from 'lit';

export const dryRunPublishStyles = css`
  :host {
    display: block;
    font-size: var(--str-text-md);
    color: var(--str-color-on-surface);
  }
  h3 {
    margin: 0 0 0.5rem;
    font-size: var(--str-text-lg);
  }
  p {
    margin: 0 0 0.75rem;
    color: var(--str-color-on-surface-variant);
  }
  ul {
    margin: 0 0 0.75rem;
    padding-left: 1.25rem;
  }
  li {
    margin: 0.25rem 0;
  }
  .kind,
  .note {
    color: var(--str-color-on-surface-variant);
  }
  .ok {
    color: var(--str-color-success);
  }
  .error {
    color: var(--str-color-error);
  }
`;
