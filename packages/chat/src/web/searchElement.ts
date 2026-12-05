/**
 * <np-chat-search>: finds messages of a conversation by their text. Choosing one fires `chat-jump`
 * with its id. Parts: `card`, `input`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { Chat } from '../chat';
import { nameOf } from '../people';
import { searchTimeline, timeline } from '../timeline';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';
import { clock, dayName } from './parts';

@customElement('np-chat-search')
export class NpChatSearch extends NpElement {
  static override styles = [...npStyles];

  @property({ attribute: false }) chat?: Chat;
  @property() conversation = '';
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  @state() _query = '';

  override render() {
    const { chat, messages: m, _query: query } = this;
    if (!chat) return nothing;
    const found = searchTimeline(timeline(chat.messages(this.conversation), chat.pubkey), query);
    return html`<input
        class="np-input"
        part="input"
        type="search"
        autofocus
        aria-label=${m.searchChat}
        placeholder=${m.searchChat}
        @input=${(e: Event) => {
          this._query = (e.target as HTMLInputElement).value;
        }}
      />
      ${found.map(
        ({ message, text }) =>
          html`<button
            type="button"
            class="np-list-item"
            part="card"
            @click=${() => this.dispatchEvent(new CustomEvent('chat-jump', { detail: message.id }))}
          >
            <span
              ><span class="np-hint"
                >${nameOf(message.pubkey)} · ${dayName(message.created_at, m)}
                ${clock(message.created_at)}</span
              ><br />${text.slice(0, 200)}</span
            >
          </button>`
      )}
      ${query.trim() && found.length === 0 ? html`<div class="np-empty">${m.nothingFound}</div>` : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-search': NpChatSearch;
  }
}
