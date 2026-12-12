/**
 * @stufftr/web - Styles of <str-field-action-panel>: a field action with a choice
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
      background: var(--str-color-surface-container-lowest);
      color: var(--str-color-on-surface);
      border: 1px solid var(--str-color-outline-variant);
      border-radius: var(--str-radius-sm);
      box-shadow: 0 8px 24px color-mix(in srgb, var(--str-color-shadow) 15%, transparent);
      font-size: var(--str-text-md);
    }
    str-choice-list {
      margin-top: var(--str-space-3);
    }
`;
