import { css } from 'lit';

/** Styles of <str-venue-input> */
export const venueInputStyles = css`
  :host {
    display: block;
  }

  .container {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  /* Venue search */
  .search-row {
    display: flex;
    gap: 0.5rem;
  }

  .search-input {
    flex: 1;
  }

  /* Results */
  .results {
    border: 1px solid var(--str-color-outline-variant);
    border-radius: var(--str-radius-sm);
    max-height: 200px;
    overflow-y: auto;
    background: var(--str-color-surface-container-lowest);
    box-shadow: 0 4px 6px -1px color-mix(in srgb, var(--str-color-shadow) 10%, transparent);
  }

  .result-item {
    padding: 0.5rem 0.75rem;
    cursor: pointer;
    font-size: var(--str-text-sm);
    border-bottom: 1px solid var(--str-color-outline-variant);
    line-height: 1.4;
  }

  .result-item:last-child {
    border-bottom: none;
  }

  .result-item:hover {
    background: var(--str-color-primary-container);
  }

  .result-type {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
  }

  /* Venue card */
  .venue-card {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.625rem 0.75rem;
    background: var(--str-color-surface-container-low);
    border: 1px solid var(--str-color-outline-variant);
    border-radius: var(--str-radius-md);
  }

  .venue-name {
    font-weight: 600;
    font-size: var(--str-text-md);
    color: var(--str-color-success);
  }

  .venue-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
  }

  .venue-meta a {
    color: var(--str-color-primary);
    text-decoration: none;
  }

  .venue-meta a:hover {
    text-decoration: underline;
  }

  .loading {
    font-size: var(--str-text-sm);
    color: var(--str-color-on-surface-variant);
    padding: 0.25rem 0;
  }

`;
