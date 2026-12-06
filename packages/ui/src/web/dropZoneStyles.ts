/** Styles of <np-drop-zone> and <np-choice-list> */

import { css } from 'lit';

export const dropZoneStyles = css`
  :host {
    display: block;
  }
  .drop {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--np-space-2);
    padding: var(--np-space-4) var(--np-space-3);
    border: 2px dashed var(--np-color-outline-variant);
    border-radius: var(--np-radius-sm);
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-sm);
    text-align: center;
  }
  .drop.over {
    border-color: var(--np-color-primary);
    background: color-mix(in srgb, var(--np-color-primary) 6%, transparent);
  }
  .drop .np-icon {
    width: 2em;
    height: 2em;
    color: var(--np-color-primary);
  }
  input[type='file'] {
    display: none;
  }
`;

export const choiceListStyles = css`
  :host {
    display: block;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    margin-bottom: var(--np-space-1);
    padding: 0;
    font-weight: 600;
  }
  .option {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0 var(--np-space-2);
    padding: var(--np-space-1) var(--np-space-1);
    border-radius: var(--np-radius-sm);
    cursor: pointer;
  }
  .option:hover {
    background: var(--np-color-surface-container-low);
  }
  .option input {
    grid-row: span 2;
    align-self: start;
    margin: 0.2em 0 0;
  }
  .description,
  .hint {
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-sm);
  }
  .hint {
    margin: var(--np-space-2) 0 0;
  }
`;
