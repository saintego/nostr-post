/** Styles of <nostr-post-offline> (tokens only) */

import { css } from 'lit';

export const offlineStyles = css`
  :host {
    display: block;
  }
  :host([hidden]) {
    display: none;
  }
`;
