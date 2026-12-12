/** Styles of <str-media-input>, light and dark (`dark` class on an ancestor) */

import { css } from 'lit';

export const mediaInputStyles = css`
  :host {
    display: block;
  }
  .container {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .upload-later {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 0.5rem;
    font-size: var(--str-text-sm);
  }
  /* Gallery */
  .gallery {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .gallery-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    width: 120px;
  }
  .alt-input {
    min-height: 2em;
    padding: var(--str-space-1) var(--str-space-2);
    font-size: var(--str-text-sm);
  }

  .gallery-card {
    position: relative;
    border: 1px solid var(--str-color-outline-variant);
    border-radius: var(--str-radius-sm);
    overflow: hidden;
    width: 120px;
    height: 90px;
    background: var(--str-color-surface-container);
  }
  .gallery-card img,
  .gallery-card video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .gallery-card .badge {
    position: absolute;
    bottom: 4px;
    left: 4px;
    background: color-mix(in srgb, var(--str-color-scrim) 60%, transparent);
    color: var(--str-color-on-scrim);
    padding: 0 4px;
    border-radius: var(--str-radius-xs);
    font-size: var(--str-text-xs);
  }
  .gallery-card .placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--str-text-xs);
    color: var(--str-color-on-surface-variant);
    padding: 0.25rem;
    word-break: break-all;
    text-align: center;
  }
  .gallery-card .remove-btn {
    position: absolute;
    top: 2px;
    right: 2px;
    background: color-mix(in srgb, var(--str-color-scrim) 60%, transparent);
    color: var(--str-color-on-scrim);
    border: none;
    border-radius: 50%;
    width: 22px;
    height: 22px;
    cursor: pointer;
    font-size: var(--str-text-sm);
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .gallery-card .remove-btn:hover {
    background: color-mix(in srgb, var(--str-color-error) 80%, transparent);
  }

  /* Phones: one row of buttons, no "or" */
  .phone-picker {
    flex-wrap: wrap;
    gap: var(--str-space-2);
  }
  .touch .separator {
    display: none;
  }
  .camera-input,
  .file-input {
    display: none;
  }

  /* URL input */
  .url-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .separator {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
    text-transform: uppercase;
    font-weight: 600;
    letter-spacing: 0.05em;
  }
  .url-input {
    flex: 1;
  }

  /* Progress & status */
  .progress-bar {
    height: 4px;
    background: var(--str-color-secondary-container);
    border-radius: var(--str-radius-full);
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    background: var(--str-color-primary);
    transition: width 0.3s;
    border-radius: var(--str-radius-xs);
  }
  .upload-status {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
    text-align: center;
  }

`;
