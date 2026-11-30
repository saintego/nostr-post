/**
 * The offline cache's keep plan: which events it keeps, and in which category (the storage
 * budget, #455, counts and evicts per category). Pure functions over events.
 */

import type { SignedEvent } from '@nostr-post/signer';

/** Why an event is kept */
export type KeepCategory = 'own' | 'followed' | 'conversation' | 'seen';

export interface KeepPlan {
  /** The user: their events are kept, and never evicted */
  pubkey?: string;
  /** Authors whose events are kept (default: the user's follow list, once cached) */
  follows?: string[];
  /** Root event ids of open conversations: the root and every reply are kept */
  conversations?: string[];
  /** Keep every other event read too (an offline reader); default false */
  seen?: boolean;
}

/** Event ids a reply or comment points to as its root or parent (`e`, `E` tags) */
const referencedIds = (event: SignedEvent): string[] =>
  event.tags.filter((t) => (t[0] === 'e' || t[0] === 'E') && t[1]).map((t) => t[1] as string);

/** The category to keep `event` in under `plan`, or undefined to not keep it */
export function keepCategory(event: SignedEvent, plan: KeepPlan): KeepCategory | undefined {
  if (plan.pubkey && event.pubkey === plan.pubkey) return 'own';
  if (plan.follows?.includes(event.pubkey)) return 'followed';
  const open = plan.conversations ?? [];
  if (open.includes(event.id) || referencedIds(event).some((id) => open.includes(id))) {
    return 'conversation';
  }
  return plan.seen ? 'seen' : undefined;
}

/** The pubkeys a follow list (kind 3) names */
export const followsIn = (followList: SignedEvent): string[] =>
  followList.tags.filter((t) => t[0] === 'p' && t[1]).map((t) => t[1] as string);
