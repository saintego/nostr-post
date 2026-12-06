/** Names and pictures of people and chats */

import { decodeProfile, encodeNpub } from '@nostr-post/core/nip19';
import { getCachedProfile } from '@nostr-post/signer';
import type { Conversation } from './types';

export const nameOf = (pubkey: string): string => {
  const profile = getCachedProfile(pubkey);
  return (
    profile?.display_name || profile?.name || `${(encodeNpub(pubkey) ?? pubkey).slice(0, 12)}…`
  );
};

/** A text with its mentions (`nostr:npub1…`, NIP-27) as names: `@Alice` */
export const withNames = (text: string): string =>
  text.replace(/nostr:((?:npub1|nprofile1)[a-z0-9]+)/g, (mention, code: string) => {
    const pubkey = decodeProfile(code)?.pubkey;
    return pubkey ? `@${nameOf(pubkey)}` : mention;
  });

/** Only https pictures: others aren't loaded */
export const pictureOf = (pubkey: string): string | undefined => {
  const picture = getCachedProfile(pubkey)?.picture;
  return picture?.startsWith('https://') ? picture : undefined;
};

const others = (conversation: Conversation, self: string): readonly string[] =>
  conversation.members.filter((m) => m !== self);

/** A chat's title, or the people in it; `you`: how the user's notes to self are called */
export const conversationName = (conversation: Conversation, self: string, you: string): string => {
  if (conversation.title) return conversation.title;
  const people = others(conversation, self);
  if (people.length > 0) return people.slice(0, 4).map(nameOf).join(', ');
  return conversation.members.length > 0 ? you : conversation.target.slice(0, 12);
};

export const conversationPicture = (
  conversation: Conversation,
  self: string
): string | undefined => {
  if (conversation.picture?.startsWith('https://')) return conversation.picture;
  const [only, ...more] = others(conversation, self);
  return only && more.length === 0 ? pictureOf(only) : undefined;
};
