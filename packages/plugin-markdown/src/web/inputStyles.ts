/**
 * @stufftr/plugin-markdown - Styles of <str-markdown-input> (colors from the --str-* tokens)
 */

import { css } from 'lit';

export const markdownInputStyles = css`
  :host {
    display: block;
  }
  .container {
    border: 1px solid var(--str-color-outline);
    border-radius: var(--str-radius-xs);
    overflow: hidden;
    background: var(--str-color-surface-container-lowest);
  }
  .container:focus-within {
    border-color: var(--str-color-primary);
    box-shadow: inset 0 0 0 1px var(--str-color-primary);
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--str-space-2);
    padding: var(--str-space-1) var(--str-space-2);
    border-bottom: 1px solid var(--str-color-outline-variant);
    background: var(--str-color-surface-container-low);
  }
  .toolbar-spacer {
    flex: 1;
  }
  /* The editor fills the card: its own border and the chat's height limit aren't wanted here */
  .editor {
    --str-markdown-live-max-height: none;
    --str-markdown-wysiwyg-max-height: none;
  }
  .editor::part(input) {
    min-height: var(--str-markdown-input-min-height, 200px);
    padding: var(--str-space-3) var(--str-space-4);
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: transparent;
  }
  .footer {
    padding: var(--str-space-1) var(--str-space-3);
    border-top: 1px solid var(--str-color-outline-variant);
    color: var(--str-color-on-surface-variant);
    font-size: var(--str-text-xs);
    text-align: right;
  }
`;
