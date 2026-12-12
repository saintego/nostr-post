import { css } from 'lit';

export const qrStyles = css`
  /* Never wider than its container: a long invoice's code shrinks to fit (it stays scannable) */
  :host {
    display: block;
    min-width: 0;
    max-width: 100%;
  }

  .qr {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--str-space-2);
    width: 100%;
    min-width: 0;
  }

  /* QR codes scan best dark on light, so the image keeps its own white square in dark themes */
  .qr-image {
    max-width: 100%;
    padding: 0;
    border: 0;
    line-height: 0;
    border-radius: var(--str-radius-sm);
    overflow: hidden;
    background: none;
    cursor: zoom-in;
  }

  .qr-image:focus-visible {
    outline: 2px solid var(--str-color-primary);
    outline-offset: 2px;
  }

  str-dialog::part(dialog) {
    width: min(100vw - 1rem, 100dvh - 7rem);
  }

  .qr-large {
    line-height: 0;
    border-radius: var(--str-radius-sm);
    overflow: hidden;
  }

  .qr-large svg {
    width: 100%;
    height: auto;
  }

  .qr-large-text {
    display: block;
    margin: var(--str-space-3) 0 0;
  }

  .qr-image svg {
    width: 100%;
    height: auto;
  }

  .qr-text {
    max-width: 100%;
    font-family: var(--str-font-family-mono);
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
    overflow-wrap: anywhere;
    text-align: center;
  }

  .qr-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--str-space-2);
    justify-content: center;
  }

  .qrs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--str-space-4);
  }

  .qr-row {
    display: flex;
    gap: var(--str-space-2);
    align-items: center;
  }

  .qr-row input {
    flex: 1;
    min-width: 0;
  }
`;
