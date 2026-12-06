/**
 * <np-chat-sync>: in the chat list, says when the user's sync waits for them (e.g. after signing in
 * again), as their private chats are there; its button opens <nostr-post-sync>. Parts: `button`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { onHistorySync, waitingSync } from '../browser/history';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';

@customElement('np-chat-sync')
export class NpChatSync extends NpElement {
  static override styles = [
    ...npStyles,
    css`
      .notice {
        display: flex;
        align-items: center;
        gap: var(--np-space-2);
        margin: var(--np-space-2) var(--np-space-3);
      }
      span {
        flex: 1;
      }
      nostr-post-sync {
        display: block;
        margin: var(--np-space-2) var(--np-space-3);
      }
    `,
  ];

  /** The account whose chats are listed */
  @property() pubkey = '';
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  /** Shown in place, not in a dialog: that would cover the signer's questions */
  @state() _open = false;
  _stop?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = onHistorySync(() => {
      if (!waitingSync(this.pubkey)) this._open = false;
      this.requestUpdate();
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stop?.();
  }

  async _show(): Promise<void> {
    await import('@nostr-post/local/web/sync');
    this._open = true;
  }

  override render() {
    const m = this.messages;
    const sync = waitingSync(this.pubkey);
    if (!sync) return nothing;
    if (this._open) return html`<nostr-post-sync .sync=${sync}></nostr-post-sync>`;
    return html`<div class="notice np-message np-info" role="status">
      <span>${m.syncWaits}</span>
      <button
        type="button"
        class="np-button np-tonal np-small"
        part="button"
        @click=${() => void this._show()}
      >
        ${m.syncOpen}
      </button>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-sync': NpChatSync;
  }
}
