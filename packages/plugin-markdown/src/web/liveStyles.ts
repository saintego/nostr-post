/** Styles of <str-markdown-live>: the formats, and the Markdown signs faint */

import { css } from 'lit';

export const markdownLiveStyles = css`
  :host {
    display: block;
  }
  .box {
    min-height: 2.75em;
    max-height: var(--str-markdown-live-max-height, 10em);
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: var(--str-line-height);
    cursor: text;
  }
  .box:empty::before {
    content: attr(placeholder);
    color: var(--str-color-on-surface-variant);
    opacity: 0.8;
    pointer-events: none;
  }
  .m-sign {
    color: var(--str-color-on-surface-variant);
    opacity: 0.6;
  }
  .m-bold,
  .m-heading {
    font-weight: 700;
  }
  .m-h1 {
    font-size: var(--str-text-2xl);
  }
  .m-h2 {
    font-size: var(--str-text-xl);
  }
  .m-h3 {
    font-size: var(--str-text-lg);
  }
  /* A list item's line: wrapped lines start under its text, not under the sign */
  .m-item {
    display: block;
    padding-left: var(--str-space-5);
  }
  .m-bullet {
    display: inline-block;
    min-width: var(--str-space-5);
    margin-left: calc(-1 * var(--str-space-5));
    color: var(--str-color-primary);
    opacity: 1;
  }
  /* A mention shows its name; its text (nostr:npub1…) stays in the box, hidden */
  .m-mention[data-name] {
    font-size: 0;
  }
  .m-mention[data-name]::before {
    content: attr(data-name);
    padding: 0 var(--str-space-1);
    border-radius: var(--str-radius-xs);
    background: var(--str-color-surface-container-high);
    color: var(--str-color-primary);
    font-size: var(--str-text-md);
  }
  .m-image {
    color: var(--str-color-primary);
  }
  .m-rule {
    display: inline-block;
    width: 100%;
    background: linear-gradient(var(--str-color-outline-variant), var(--str-color-outline-variant))
      center / 100% 1px no-repeat;
  }
  .m-italic {
    font-style: italic;
  }
  .m-strike {
    text-decoration: line-through;
  }
  .m-code {
    font-family: var(--str-font-family-mono);
    background: var(--str-color-surface-container-high);
    border-radius: var(--str-radius-xs);
  }
  .m-link {
    color: var(--str-color-primary);
  }
  .m-quote {
    color: var(--str-color-on-surface-variant);
    font-style: italic;
  }
`;
