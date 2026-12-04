import { css } from 'lit';

export const eventDataStyles = css`
  :host {
    display: block;
    font-size: var(--np-text-sm);
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--np-space-1) var(--np-space-3);
    margin: 0;
  }
  dt {
    color: var(--np-color-on-surface-variant);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  ul {
    margin: 0;
    padding-left: var(--np-space-4);
  }
  h4 {
    display: flex;
    gap: var(--np-space-3);
    align-items: center;
    margin: var(--np-space-4) 0 var(--np-space-1);
  }
  td {
    padding: 0 var(--np-space-2) var(--np-space-1) 0;
    vertical-align: top;
    overflow-wrap: anywhere;
  }
  pre,
  .sig {
    display: block;
    margin: 0;
    padding: var(--np-space-2);
    overflow: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--np-color-surface-container-low);
    border-radius: var(--np-radius-xs);
  }
`;
