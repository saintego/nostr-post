/** Styles of <str-media-gallery> (colors from the --str-* tokens, light and dark) */

import { css } from 'lit';

export const galleryStyles = css`
  :host {
    display: block;
    margin-top: 1rem;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  h3 {
    font-size: var(--str-text-lg);
    margin: 0 0 0.375rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
    gap: 0.375rem;
  }
  .thumb {
    padding: 0;
    border: none;
    background: var(--str-color-surface-container);
    border-radius: var(--str-radius-sm);
    overflow: hidden;
    cursor: pointer;
    aspect-ratio: 1;
  }
  .thumb {
    position: relative;
  }
  .thumb img,
  .thumb video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .badge {
    position: absolute;
    right: 0.25rem;
    bottom: 0.25rem;
    padding: 0.125rem 0.375rem;
    font-size: var(--str-text-sm);
    color: var(--str-color-on-scrim);
    background: color-mix(in srgb, var(--str-color-scrim) 55%, transparent);
    border-radius: var(--str-radius-xs);
  }
  .status {
    color: var(--str-color-on-surface-variant);
    font-size: var(--str-text-sm);
  }
  button.more {
    margin-top: 0.5rem;
  }
`;
