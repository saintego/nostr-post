/** Styles of <np-markdown-wysiwyg>: the text as readers see it, while it's written */

import { css } from 'lit';

export const markdownWysiwygStyles = css`
  :host {
    display: block;
  }
  .box {
    position: relative;
    min-height: var(--np-markdown-wysiwyg-min-height, 2.75em);
    max-height: var(--np-markdown-wysiwyg-max-height, 10em);
    overflow-y: auto;
    overflow-wrap: anywhere;
    line-height: var(--np-line-height);
    cursor: text;
  }
  .box.empty::before {
    content: attr(placeholder);
    position: absolute;
    color: var(--np-color-on-surface-variant);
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
    margin: 0 0 var(--np-space-2);
  }
  h1,
  h2,
  h3 {
    margin: var(--np-space-3) 0 var(--np-space-2);
    line-height: 1.25;
  }
  h1 {
    font-size: var(--np-text-2xl);
  }
  h2 {
    font-size: var(--np-text-xl);
  }
  h3 {
    font-size: var(--np-text-lg);
  }
  ul,
  ol {
    padding-left: var(--np-space-5);
  }
  blockquote {
    padding-left: var(--np-space-3);
    border-left: 3px solid var(--np-color-outline-variant);
    color: var(--np-color-on-surface-variant);
  }
  code {
    padding: 0 var(--np-space-1);
    font-family: var(--np-font-family-mono);
    background: var(--np-color-surface-container-high);
    border-radius: var(--np-radius-xs);
  }
  pre {
    padding: var(--np-space-2) var(--np-space-3);
    overflow-x: auto;
    background: var(--np-color-surface-container-high);
    border-radius: var(--np-radius-sm);
  }
  pre code {
    padding: 0;
    background: none;
  }
  a {
    color: var(--np-color-primary);
  }
  img {
    max-width: 100%;
    border-radius: var(--np-radius-sm);
  }
  hr {
    border: none;
    border-top: 1px solid var(--np-color-outline-variant);
    margin: var(--np-space-3) 0;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    padding: var(--np-space-1) var(--np-space-2);
    border: 1px solid var(--np-color-outline-variant);
  }
  .mention {
    padding: 0 var(--np-space-1);
    border-radius: var(--np-radius-xs);
    background: var(--np-color-surface-container-high);
    color: var(--np-color-primary);
    white-space: nowrap;
  }
`;
