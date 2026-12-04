/** Which chats a list shows */

import type { ConversationSummary } from './chat';
import { conversationName } from './people';

export interface ChatFilter {
  /** Only chats over these transports */
  transports?: readonly string[];
  unread?: boolean;
  /** Only chats with all of these people (hex), e.g. from a NIP-51 list's `p` tags */
  members?: readonly string[];
  /** Only chats with anyone of these people */
  anyOf?: readonly string[];
  archived?: boolean;
}

/** `nip17,unread`: transports and `unread` or `archived`, as an attribute lists them */
export function parseChatFilter(text: string): ChatFilter {
  const words = text.split(/[\s,]+/).filter(Boolean);
  const flags = ['unread', 'archived'];
  const transports = words.filter((word) => !flags.includes(word));
  return {
    ...(transports.length > 0 ? { transports } : {}),
    ...(words.includes('unread') ? { unread: true } : {}),
    ...(words.includes('archived') ? { archived: true } : {}),
  };
}

export const matchesFilter = (
  { conversation, settings, unread }: ConversationSummary,
  filter: ChatFilter
): boolean =>
  (settings.archived ?? false) === (filter.archived ?? false) &&
  (!filter.unread || unread > 0 || !!settings.unread) &&
  (!filter.transports || filter.transports.includes(conversation.transport)) &&
  (filter.members ?? []).every((m) => conversation.members.includes(m)) &&
  (!filter.anyOf || filter.anyOf.some((m) => conversation.members.includes(m)));

export const matchesSearch = (
  { conversation, lastText }: ConversationSummary,
  query: string,
  pubkey: string
): boolean =>
  `${conversationName(conversation, pubkey, '')} ${lastText}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());

/**
 * One row per group of people: a private chat also open over a less secure transport shows as
 * the more secure one, unless the other has news
 */
export function mergeSamePeople(list: readonly ConversationSummary[]): ConversationSummary[] {
  const key = ({ conversation: c, level }: ConversationSummary) =>
    level === 'public' || c.title || c.members.length === 0
      ? c.id
      : [...c.members].sort().join('+');
  const best = new Map<string, ConversationSummary>();
  for (const summary of list) {
    const known = best.get(key(summary));
    const isBetter = known?.unread === 0 && summary.level === 'high' && known.level !== 'high';
    if (!known || isBetter || (summary.unread > 0 && known.unread === 0)) {
      best.set(key(summary), summary);
    }
  }
  return list.filter((summary) => best.get(key(summary)) === summary);
}
