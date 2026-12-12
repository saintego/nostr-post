import { css } from 'lit';

export const eventDataStyles = css`
  :host {
    display: block;
    font-size: var(--str-text-sm);
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--str-space-1) var(--str-space-3);
    margin: 0;
  }
  dt {
    color: var(--str-color-on-surface-variant);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  ul {
    margin: 0;
    padding-left: var(--str-space-4);
  }
  h4 {
    display: flex;
    gap: var(--str-space-3);
    align-items: center;
    margin: var(--str-space-4) 0 var(--str-space-1);
  }
  td {
    padding: 0 var(--str-space-2) var(--str-space-1) 0;
    vertical-align: top;
    overflow-wrap: anywhere;
  }
  pre,
  .sig {
    display: block;
    margin: 0;
    padding: var(--str-space-2);
    overflow: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--str-color-surface-container-low);
    border-radius: var(--str-radius-xs);
  }
`;
