/**
 * @nostr-post/web - Styles of <nostr-post-menu> and its dialogs
 */

import { css } from 'lit';

export const postMenuStyles = css`
  :host {
    position: relative;
    display: inline-block;
    font-size: var(--np-text-sm);
  }
  .menu {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 10;
  }
  .item-dialog::part(dialog),
  .raw-dialog::part(dialog) {
    width: min(48rem, calc(100vw - 2 * var(--np-space-4)));
  }
`;
