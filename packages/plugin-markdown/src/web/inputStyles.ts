/**
 * @nostr-post/plugin-markdown - Styles of <np-markdown-input> (colors from the --np-* tokens)
 */

import { css } from 'lit';

export const markdownInputStyles = css`
  :host {
    display: block;
  }
  .container {
    border: 1px solid var(--np-color-outline);
    border-radius: var(--np-radius-xs);
    overflow: hidden;
    background: var(--np-color-surface-container-lowest);
  }
  .container:focus-within {
    border-color: var(--np-color-primary);
    box-shadow: inset 0 0 0 1px var(--np-color-primary);
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--np-space-2);
    padding: var(--np-space-1) var(--np-space-2);
    border-bottom: 1px solid var(--np-color-outline-variant);
    background: var(--np-color-surface-container-low);
  }
  .toolbar-spacer {
    flex: 1;
  }
  /* The editor fills the card: its own border and the chat's height limit aren't wanted here */
  .editor {
    --np-markdown-live-max-height: none;
  }
  .editor::part(input) {
    min-height: var(--np-markdown-live-min-height, 200px);
    padding: var(--np-space-3) var(--np-space-4);
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: transparent;
  }
  .preview {
    display: block;
    padding: var(--np-space-3) var(--np-space-4);
  }
  .footer {
    padding: var(--np-space-1) var(--np-space-3);
    border-top: 1px solid var(--np-color-outline-variant);
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-xs);
    text-align: right;
  }
`;
