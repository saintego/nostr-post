/**
 * @nostr-post/web - Styles of <np-field-action-panel>: a field action with a choice
 */

import { css } from 'lit';

export const fieldActionStyles = css`
    :host {
      display: inline-block;
    }
    .panel {
      position: fixed;
      inset: auto;
      margin: 0;
      width: min(20rem, calc(100vw - 1rem));
      max-height: calc(100vh - 1rem);
      overflow: auto;
      padding: 0.75rem;
      background: var(--np-color-surface-container-lowest);
      color: var(--np-color-on-surface);
      border: 1px solid var(--np-color-outline-variant);
      border-radius: var(--np-radius-sm);
      box-shadow: 0 8px 24px color-mix(in srgb, var(--np-color-shadow) 15%, transparent);
      font-size: var(--np-text-md);
    }
    np-choice-list {
      margin-top: var(--np-space-3);
    }
`;
