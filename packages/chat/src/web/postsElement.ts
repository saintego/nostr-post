/**
 * <np-chat-posts>: a group's private posts, from the chat's "⋯" menu. A composer that publishes to
 * the group's space, and its posts. Only for groups whose keys come from the chat (Marmot), with
 * rows the app opens (`startChatHistory({ open })`). Parts: `error`, `button`.
 */

import '@nostr-post/web/composer';
import '@nostr-post/web/view';
import type { SignedEvent } from '@nostr-post/signer';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { groupRows } from '../browser/history';
import type { Chat } from '../chat';
import { type GroupSpace, groupSpace } from '../groupSpace';
import { conversationName } from '../people';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';

// Module state: a group's space stays open once opened, for its composers and views
const spaces = new Map<string, GroupSpace>();

const POSTS = [{ kinds: [1] }];

async function spaceOf(
  chat: Chat,
  conversation: string,
  you: string
): Promise<GroupSpace | undefined> {
  const key = `${chat.pubkey}:${conversation}`;
  const known = spaces.get(key);
  if (known) return known;
  const rows = await groupRows()?.();
  if (!rows) return undefined;
  const open = chat.conversation(conversation);
  // Shown where the composer offers it
  const name = open ? conversationName(open, chat.pubkey, you) : conversation;
  const space = groupSpace(chat, conversation, name, rows);
  spaces.set(key, space);
  return space;
}

@customElement('np-chat-posts')
export class NpChatPosts extends NpElement {
  static override styles = [
    ...npStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--np-space-3);
      }
      p {
        margin: 0;
        color: var(--np-color-on-surface-variant);
      }
    `,
  ];

  @property({ attribute: false }) chat?: Chat;
  @property() conversation = '';
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  @state() _status: 'opening' | 'open' | 'notOpen' = 'opening';
  @state() _posts: readonly SignedEvent[] = [];
  _unsubscribe?: () => void;

  override updated(changed: Map<string, unknown>): void {
    if (changed.has('chat') || changed.has('conversation')) void this._open();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }

  async _open(): Promise<void> {
    const { chat, conversation } = this;
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    if (!chat || !conversation) return;
    this._status = 'opening';
    const space = await spaceOf(chat, conversation, this.messages.you);
    const started = await space?.start();
    if (!space || !started?.success) {
      this._status = 'notOpen';
      return;
    }
    const show = async () => {
      const found = await space.store.query(POSTS);
      this._posts = found.success ? found.data : [];
    };
    this._unsubscribe = space.store.subscribe(POSTS, () => void show());
    this._status = 'open';
    await show();
  }

  override render() {
    const { messages: m, _status: status } = this;
    if (status === 'opening') return html`<p role="status">${m.postsOpening}</p>`;
    if (status === 'notOpen') {
      return html`<div class="np-message np-error" part="error" role="alert">${m.postsNotOpen}</div>
        <button type="button" class="np-button np-outlined" part="button" @click=${() => void this._open()}>
          ${m.retry}
        </button>`;
    }
    return html`<p>${m.postsAbout}</p>
      <nostr-post-composer auto-publish hide-header .space=${this.conversation}></nostr-post-composer>
      ${this._posts.length ? this._posts.map((event) => html`<nostr-post-view .event=${event}></nostr-post-view>`) : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-posts': NpChatPosts;
  }
}
