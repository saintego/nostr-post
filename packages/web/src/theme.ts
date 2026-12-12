/**
 * @stufftr/web - Shared theme
 *
 * The visual language comes from @stufftr/ui (tokens and primitives); these are the
 * rules @stufftr/web's components share on top of it.
 */

import { strStyles } from '@stufftr/ui/web';
import { type CSSResultGroup, css } from 'lit';

const webBase = css`
  :host {
    display: block;
  }

  /* Messages: the same look as str-message */
  .error,
  .success {
    margin: var(--str-space-2) 0;
    padding: var(--str-space-3) var(--str-space-4);
    border: 1px solid;
    border-radius: var(--str-radius-sm);
    font-size: var(--str-text-md);
  }

  .error {
    background: var(--str-color-error-container);
    border-color: color-mix(in srgb, var(--str-color-error) 35%, transparent);
    color: var(--str-color-on-error-container);
  }

  .success {
    background: var(--str-color-success-container);
    border-color: color-mix(in srgb, var(--str-color-success) 35%, transparent);
    color: var(--str-color-on-success-container);
  }

  .loading {
    padding: var(--str-space-8) var(--str-space-4);
    color: var(--str-color-on-surface-variant);
    text-align: center;
  }

  /* Form fields: the same look as str-field / str-input */
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--str-space-1);
    margin-bottom: var(--str-space-4);
  }

  .field label {
    color: var(--str-color-on-surface);
    font-size: var(--str-text-sm);
    font-weight: 500;
  }

  .field input:not([type='checkbox']),
  .field textarea {
    width: 100%;
    min-height: 2.75em;
    padding: var(--str-space-2) var(--str-space-3);
    border: 1px solid var(--str-color-outline);
    border-radius: var(--str-radius-xs);
    background: var(--str-color-surface-container-lowest);
    color: var(--str-color-on-surface);
    font: inherit;
    font-size: var(--str-text-md);
    transition:
      border-color var(--str-motion-duration) var(--str-motion-easing),
      box-shadow var(--str-motion-duration) var(--str-motion-easing);
  }

  .field input:focus,
  .field textarea:focus {
    outline: none;
    border-color: var(--str-color-primary);
    box-shadow: inset 0 0 0 1px var(--str-color-primary);
  }

  /* A yes/no field: its box at the start, its own size */
  .field input[type='checkbox'] {
    align-self: flex-start;
    width: 1.25em;
    height: 1.25em;
    margin: 0;
    accent-color: var(--str-color-primary);
  }

  .field textarea {
    min-height: 6em;
    resize: vertical;
  }

  .field-error {
    color: var(--str-color-error);
    font-size: var(--str-text-sm);
  }

  /* Buttons without a primitive class: the look of str-button (outlined), .primary filled */
  button:not([class*='str-']) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--str-space-2);
    min-height: 2.5em;
    padding: 0 var(--str-space-4);
    border: 1px solid var(--str-color-outline-variant);
    border-radius: var(--str-radius-full);
    background: transparent;
    color: var(--str-color-primary);
    font: inherit;
    font-size: var(--str-text-md);
    font-weight: 500;
    cursor: pointer;
    transition:
      background-color var(--str-motion-duration) var(--str-motion-easing),
      box-shadow var(--str-motion-duration) var(--str-motion-easing);
  }

  button:not([class*='str-']):hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 8%, transparent);
  }

  button:not([class*='str-']):focus-visible {
    outline: none;
    box-shadow: var(--str-focus-ring);
  }

  button:not([class*='str-']):disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  button:not([class*='str-']).primary {
    background: var(--str-color-primary);
    border-color: var(--str-color-primary);
    color: var(--str-color-on-primary);
  }

  button:not([class*='str-']).primary:hover:not(:disabled) {
    background: color-mix(in srgb, var(--str-color-on-primary) 10%, var(--str-color-primary));
    box-shadow: var(--str-elevation-1);
  }

  .required::after {
    content: ' *';
    color: var(--str-color-error);
  }
`;

/** Shared styles of @stufftr/web's components: the ui primitives, then the web rules */
export const baseStyles: CSSResultGroup = [...strStyles, webBase];
