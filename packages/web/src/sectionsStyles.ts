/** Styles of <str-post-sections> (colors from the --str-* tokens, light and dark) */

import { css } from 'lit';

export const sectionsStyles = css`
  :host {
    display: block;
  }
  section {
    margin-top: 1rem;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .head {
    margin-bottom: var(--str-space-2);
  }
  .item {
    padding: 0.375rem 0;
    border-top: 1px solid var(--str-color-outline-variant);
    font-size: var(--str-text-md);
  }
  summary {
    cursor: pointer;
  }
  /* The text next to the marker; the byline below it */
  summary > div:first-child {
    display: inline;
  }
  .item-view {
    display: block;
    margin-top: 0.375rem;
  }
  .byline,
  .status {
    color: var(--str-color-on-surface-variant);
    font-size: var(--str-text-sm);
  }
  .byline {
    font-size: var(--str-text-sm);
  }
  .stats {
    font-size: var(--str-text-md);
    margin-bottom: 0.375rem;
  }
  button.more {
    margin-top: 0.375rem;
  }
  dialog {
    width: min(48rem, calc(100vw - 2 * var(--str-space-4)));
  }
  .also {
    display: flex;
    flex-wrap: wrap;
    gap: var(--str-space-2) var(--str-space-4);
    margin: 0 0 var(--str-space-3);
    padding: var(--str-space-2) var(--str-space-3);
    border: 1px solid var(--str-color-outline-variant);
    border-radius: var(--str-radius-sm);
  }
  .also-page {
    display: inline-flex;
    align-items: center;
    gap: var(--str-space-1);
  }
`;
