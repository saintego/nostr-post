/** Styles of <str-markdown-wysiwyg>: the text as readers see it, while it's written */

import { css } from 'lit';

export const markdownWysiwygStyles = css`
  :host {
    display: block;
  }
  .box {
    position: relative;
    min-height: var(--str-markdown-wysiwyg-min-height, 2.75em);
    max-height: var(--str-markdown-wysiwyg-max-height, 10em);
    overflow-y: auto;
    overflow-wrap: anywhere;
    line-height: var(--str-line-height);
    cursor: text;
  }
  .box.empty::before {
    content: attr(placeholder);
    position: absolute;
    color: var(--str-color-on-surface-variant);
    opacity: 0.8;
    pointer-events: none;
  }
  .box > :first-child {
    margin-top: 0;
  }
  .box > :last-child {
    margin-bottom: 0;
  }
  p,
  ul,
  ol,
  blockquote,
  pre,
  table {
    margin: 0 0 var(--str-space-2);
  }
  h1,
  h2,
  h3 {
    margin: var(--str-space-3) 0 var(--str-space-2);
    line-height: 1.25;
  }
  h1 {
    font-size: var(--str-text-2xl);
  }
  h2 {
    font-size: var(--str-text-xl);
  }
  h3 {
    font-size: var(--str-text-lg);
  }
  ul,
  ol {
    padding-left: var(--str-space-5);
  }
  blockquote {
    padding-left: var(--str-space-3);
    border-left: 3px solid var(--str-color-outline-variant);
    color: var(--str-color-on-surface-variant);
  }
  code {
    padding: 0 var(--str-space-1);
    font-family: var(--str-font-family-mono);
    background: var(--str-color-surface-container-high);
    border-radius: var(--str-radius-xs);
  }
  pre {
    padding: var(--str-space-2) var(--str-space-3);
    overflow-x: auto;
    background: var(--str-color-surface-container-high);
    border-radius: var(--str-radius-sm);
  }
  pre code {
    padding: 0;
    background: none;
  }
  a {
    color: var(--str-color-primary);
  }
  img {
    max-width: 100%;
    border-radius: var(--str-radius-sm);
  }
  hr {
    border: none;
    border-top: 1px solid var(--str-color-outline-variant);
    margin: var(--str-space-3) 0;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    padding: var(--str-space-1) var(--str-space-2);
    border: 1px solid var(--str-color-outline-variant);
  }
  .mention {
    padding: 0 var(--str-space-1);
    border-radius: var(--str-radius-xs);
    background: var(--str-color-surface-container-high);
    color: var(--str-color-primary);
    white-space: nowrap;
  }
`;
