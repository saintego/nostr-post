/**
 * <np-chat-info>: who sent a message, when and how, and its raw data. Parts: `button`.
 */

import { encodeNevent, encodeNpub } from '@nostr-post/core/nip19';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import type { EventFact } from '@nostr-post/ui/web/event-data';
import '@nostr-post/ui/web/event-data';
import { html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { nameOf } from '../people';
import type { TimelineEntry } from '../timeline';
import type { Conversation, SecurityLevel } from '../types';
import { transportName } from './chatHeader';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';

@customElement('np-chat-info')
export class NpChatInfo extends NpElement {
  static override styles = [...npStyles];

  @property({ attribute: false }) entry?: TimelineEntry;
  @property({ attribute: false }) conversation?: Conversation;
  @property({ attribute: false }) level: SecurityLevel = 'public';
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  override render() {
    const { entry, conversation, level, messages: m } = this;
    if (!entry || !conversation) return nothing;
    const { conversation: _c, state: _s, ...event } = entry.message;
    const { id, pubkey, kind } = event;
    const sent = new Date(event.created_at * 1000);
    const facts: EventFact[] = [
      { label: m.from, value: nameOf(pubkey) },
      { label: 'npub', value: encodeNpub(pubkey) ?? pubkey, code: true, copy: m.copyNpub },
      {
        label: m.sentAt,
        value: `${sent.toLocaleString([], { dateStyle: 'full', timeStyle: 'medium' })}${entry.edited ? ` · ${m.edited}` : ''}`,
      },
      {
        label: m.sentWith,
        value: `${transportName(conversation.transport, m)} · ${m.levels[level]}`,
      },
      ...(entry.reactions.length > 0
        ? [
            {
              label: m.reactions,
              value: entry.reactions.map((r) => `${r.emoji} ${r.pubkeys.map(nameOf).join(', ')}`),
            },
          ]
        : []),
      { label: m.kind, value: String(kind) },
      // Others can open only what is public
      ...(level === 'public'
        ? [
            {
              label: m.link,
              value:
                encodeNevent(id, {
                  relays: [...(conversation.relays ?? [])],
                  author: pubkey,
                  kind,
                }) ?? id,
              code: true,
              copy: m.copyLink,
            },
          ]
        : []),
    ];
    return html`<np-event-data
      exportparts="button"
      .facts=${facts}
      .tags=${event.tags}
      .json=${JSON.stringify(event, null, 2)}
    ></np-event-data>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-info': NpChatInfo;
  }
}
