import { css } from 'lit';

export const rsvpStyles = css`
  :host {
    display: inline-block;
    position: relative;
  }

  .who-button {
    border-style: dashed;
  }

  /* Opens leftwards: <str-rsvp> sits at the right of a view's header */
  .who {
    position: absolute;
    z-index: 10;
    right: 0;
    top: calc(100% + 0.25rem);
    min-width: 14rem;
    max-height: 20rem;
    overflow-y: auto;
    padding: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: var(--str-color-surface-container);
    border-radius: var(--str-radius-xs);
    box-shadow: var(--str-elevation-2);
  }

  .who-title {
    font-size: var(--str-text-sm);
    font-weight: 600;
    color: var(--str-color-on-surface-variant);
    margin-bottom: 0.25rem;
  }

  .rsvp {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .count {
    margin-left: 0.125rem;
    opacity: 0.8;
  }

  .error {
    margin: var(--str-space-1) 0 0;
  }
`;
