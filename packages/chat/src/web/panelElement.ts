/**
 * <nostr-chat-panel>: the chat list and the open conversation: side by side (`layout="split"`),
 * one at a time (`stacked`), or by the width it has (`auto`). See the README.
 */

import { onKnownPublicKeyChange } from '@nostr-post/signer';
import { npExportParts } from '@nostr-post/ui';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { Chat } from '../chat';
import type { ChatForm } from '../chatForm';
import type { ChatFilter } from '../listFilter';
import type { Conversation, SecurityLevel } from '../types';
import './chatElement';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';
import { panelStyles } from './chatStyles';
import './listElement';

@customElement('nostr-chat-panel')
export class NostrChatPanel extends NpElement {
  static override styles = [...npStyles, panelStyles];

  @property({ attribute: false }) chat?: Chat;
  @property({ attribute: false }) messages?: Partial<ChatMessages>;
  /** The open conversation's id */
  @property({ reflect: true }) conversation?: string;
  @property() layout: 'split' | 'stacked' | 'auto' = 'auto';
  @property() filter: string | ChatFilter = '';
  @property() create = 'dm,group';
  @property() plugins?: string;
  @property() input?: string | ChatForm;
  @property({ attribute: 'view-plugins' }) viewPlugins?: string;
  @property() mode: 'read' | 'write' | 'read-write' = 'read-write';
  @property({ attribute: 'min-security' }) minSecurity: SecurityLevel = 'public';
  @property({ attribute: 'allow-downgrade', converter: (value) => value !== 'false' })
  allowDowngrade = true;
  /** Photos and files get a button of their own next to the + menu, not an item in it */
  @property({ type: Boolean, attribute: 'files-button' }) filesButton = false;
  @property({ reflect: true }) theme?: string;

  _unfollow?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    this._unfollow = onKnownPublicKeyChange((pubkey) => {
      if (!pubkey && !this.chat) this.conversation = undefined; // signed out
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unfollow?.();
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has('theme')) this.classList.toggle('dark', this.theme === 'dark');
    // Another account: its chats are others
    if (changed.has('chat') && changed.get('chat') !== undefined) this.conversation = undefined;
  }

  _open(conversation: string | undefined): void {
    this.conversation = conversation;
  }

  override render() {
    const m = { ...DEFAULT_CHAT_MESSAGES, ...this.messages };
    const { conversation } = this;
    return html`<div class="panel ${this.layout} ${conversation ? 'open' : ''}" part="container">
      <nostr-chat-list
        exportparts=${npExportParts}
        .chat=${this.chat}
        .messages=${this.messages}
        .selected=${conversation}
        .filter=${this.filter}
        .create=${this.create}
        @chat-select=${(e: CustomEvent<Conversation>) => this._open(e.detail.id)}
      >
        <slot name="start" slot="start"></slot>
        <slot name="end" slot="end"></slot>
      </nostr-chat-list>
      <nostr-chat
        exportparts=${npExportParts}
        .chat=${this.chat}
        .messages=${this.messages}
        .conversation=${conversation}
        .plugins=${this.plugins}
        .input=${this.input}
        .viewPlugins=${this.viewPlugins}
        .mode=${this.mode}
        .minSecurity=${this.minSecurity}
        .allowDowngrade=${this.allowDowngrade}
        ?files-button=${this.filesButton}
        @chat-open=${(e: CustomEvent<Conversation>) => this._open(e.detail.id)}
        @chat-left=${() => this._open(undefined)}
      >
        <button
          slot="back"
          type="button"
          class="np-icon-button back"
          part="button"
          aria-label=${m.back}
          title=${m.back}
          @click=${() => this._open(undefined)}
        >
          ←
        </button>
      </nostr-chat>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-chat-panel': NostrChatPanel;
  }
}
