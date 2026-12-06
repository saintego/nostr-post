/** Styles of <np-markdown-live>: the formats, and the Markdown signs faint */

import { css } from 'lit';

export const markdownLiveStyles = css`
  :host {
    display: block;
  }
  .box {
    min-height: 2.75em;
    max-height: var(--np-markdown-live-max-height, 10em);
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: var(--np-line-height);
    cursor: text;
  }
  .box:empty::before {
    content: attr(placeholder);
    color: var(--np-color-on-surface-variant);
    opacity: 0.8;
    pointer-events: none;
  }
  .m-sign {
    color: var(--np-color-on-surface-variant);
    opacity: 0.6;
  }
  .m-bold,
  .m-heading {
    font-weight: 700;
  }
  .m-h1 {
    font-size: var(--np-text-2xl);
  }
  .m-h2 {
    font-size: var(--np-text-xl);
  }
  .m-h3 {
    font-size: var(--np-text-lg);
  }
  /* A list item's line: wrapped lines start under its text, not under the sign */
  .m-item {
    display: block;
    padding-left: var(--np-space-5);
  }
  .m-bullet {
    display: inline-block;
    min-width: var(--np-space-5);
    margin-left: calc(-1 * var(--np-space-5));
    color: var(--np-color-primary);
    opacity: 1;
  }
  /* A mention shows its name; its text (nostr:npub1…) stays in the box, hidden */
  .m-mention[data-name] {
    font-size: 0;
  }
  .m-mention[data-name]::before {
    content: attr(data-name);
    padding: 0 var(--np-space-1);
    border-radius: var(--np-radius-xs);
    background: var(--np-color-surface-container-high);
    color: var(--np-color-primary);
    font-size: var(--np-text-md);
  }
  .m-image {
    color: var(--np-color-primary);
  }
  .m-rule {
    display: inline-block;
    width: 100%;
    background: linear-gradient(var(--np-color-outline-variant), var(--np-color-outline-variant))
      center / 100% 1px no-repeat;
  }
  .m-italic {
    font-style: italic;
  }
  .m-strike {
    text-decoration: line-through;
  }
  .m-code {
    font-family: var(--np-font-family-mono);
    background: var(--np-color-surface-container-high);
    border-radius: var(--np-radius-xs);
  }
  .m-link {
    color: var(--np-color-primary);
  }
  .m-quote {
    color: var(--np-color-on-surface-variant);
    font-style: italic;
  }
`;
