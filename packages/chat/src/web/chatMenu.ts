/** Packages' items in the conversation's "⋯" menu, the same as posts have (Embed / Share…) */

import '@nostr-post/web/local-menu-item';
import { encodeNpub } from '@nostr-post/core/nip19';
import type { EventMenuItem } from '@nostr-post/plugins/entities';
import type { Chat } from '../chat';
import { isAtLeast } from '../security';
import type { Conversation, SecurityLevel, TransportId } from '../types';

/** Less secure private transports the user may switch a chat of the highest level to */
export const lowerTransports = (
  { transports }: Chat,
  level: SecurityLevel,
  minSecurity: SecurityLevel
): TransportId[] =>
  level === 'high' && isAtLeast('basic', minSecurity)
    ? transports.filter((t) => t.level === 'basic').map((t) => t.id)
    : [];

/** What others can open: the public channel, or a chat with the user (never whom they write to) */
const chatAttributes = (
  { transport, target, relays }: Conversation,
  level: SecurityLevel,
  pubkey: string
) =>
  level === 'public'
    ? { transport, target, ...(relays?.length ? { relays: relays.join(',') } : {}) }
    : { members: encodeNpub(pubkey) ?? pubkey };

/** An item's element, for a dialog */
export async function menuItemView(
  item: EventMenuItem,
  conversation: Conversation,
  level: SecurityLevel,
  pubkey: string
): Promise<HTMLElement> {
  await item.load?.();
  const view = document.createElement(item.tagName);
  for (const [name, value] of Object.entries(item.attributes ?? {})) view.setAttribute(name, value);
  return Object.assign(view, {
    component: 'chat',
    initial: chatAttributes(conversation, level, pubkey),
  });
}
