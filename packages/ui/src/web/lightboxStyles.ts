/** Styles of <str-lightbox> */

import { css } from 'lit';

export const lightboxStyles = css`
  dialog {
    width: min(64rem, calc(100vw - 2 * var(--str-space-4)));
    max-height: calc(100dvh - 2 * var(--str-space-4));
    padding: var(--str-space-3);
  }
  dialog::backdrop {
    background: var(--str-color-scrim);
    opacity: 0.8;
  }
  .slide {
    margin: 0;
  }
  /* Full screen: the photo as large as the screen, on the scrim */
  .slide:fullscreen {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: var(--str-space-3);
    box-sizing: border-box;
    background: var(--str-color-scrim);
    color: var(--str-color-on-scrim);
  }
  .stage {
    position: relative;
    touch-action: pan-y;
  }
  img,
  video {
    display: block;
    max-width: 100%;
    max-height: 78dvh;
    margin: 0 auto;
    border-radius: var(--str-radius-sm);
  }
  .slide:fullscreen img,
  .slide:fullscreen video {
    max-height: calc(100vh - 6rem);
  }
  .nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    background: var(--str-color-scrim);
    color: var(--str-color-on-scrim);
    opacity: 0.7;
    font-size: var(--str-text-xl);
  }
  .nav:hover,
  .nav:focus-visible {
    opacity: 1;
  }
  .prev {
    left: var(--str-space-2);
  }
  .next {
    right: var(--str-space-2);
  }
  figcaption {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin-top: 0.5rem;
    font-size: var(--str-text-md);
  }
  .alt {
    flex-basis: 100%;
  }
  .byline {
    color: var(--str-color-on-surface-variant);
    font-size: var(--str-text-sm);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
  }
  .slide:fullscreen .count,
  .slide:fullscreen button {
    color: var(--str-color-on-scrim);
  }
  a {
    color: var(--str-color-primary);
  }
`;
