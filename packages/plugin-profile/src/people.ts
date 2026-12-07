/**
 * @nostr-post/plugin-profile - finding people to pick or mention
 *
 * People the user knows come first: those the app names (`known`, e.g. the people they chat
 * with), then those they follow (their kind 3 list), then anyone found by name (NIP-50 search,
 * `searchProfiles`). Used by the composer's `@` mentions, <np-profile-input> and chats' "New
 * chat". No DOM dependencies.
 */

import {
  fetchEvents,
  fetchProfiles,
  knownPublicKey,
  type NostrProfile,
  type SignedEvent,
} from '@nostr-post/signer';
import { type FoundProfile, profileName, searchProfiles } from './search';

/** Where to look for people */
export interface PeopleSources {
  /** Pubkeys the app knows the user cares about, most relevant first (e.g. their chats) */
  known?: readonly string[];
  /** Whose follows come next; default: the signed-in user, if the app knows them */
  self?: string;
  /** Relays for the follow list and profiles; default: the signer package's relays */
  relays?: string[];
  /** Relays for the search by name (NIP-50); default: `DEFAULT_SEARCH_RELAYS` */
  searchRelays?: string[];
  /** At most this many people; default 12 */
  limit?: number;
}

/** Follows read from a list at most; a longer one is cut (its first ones are kept) */
const MAX_FOLLOWS = 500;
const DEFAULT_LIMIT = 12;

/** The pubkeys a follow list (kind 3) names, in its order, without repeats */
export function followsOf(list: { tags: readonly (readonly string[])[] } | undefined): string[] {
  const pubkeys = (list?.tags ?? []).flatMap(([name, value]) =>
    name === 'p' && typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) ? [value] : []
  );
  return [...new Set(pubkeys)];
}

/** The newest of a user's follow lists */
const newest = (events: readonly SignedEvent[]): SignedEvent | undefined =>
  [...events].sort((a, b) => b.created_at - a.created_at)[0];

const follows = new Map<string, Promise<string[]>>();

/** Whom `pubkey` follows (their newest kind 3), read once per page */
export function fetchFollows(pubkey: string, relays?: string[]): Promise<string[]> {
  const cached = follows.get(pubkey);
  if (cached) return cached;
  const read = fetchEvents({ kinds: [3], authors: [pubkey], limit: 1 }, relays)
    .then((events) => followsOf(newest(events)).slice(0, MAX_FOLLOWS))
    .catch(() => {
      follows.delete(pubkey);
      return [];
    });
  follows.set(pubkey, read);
  return read;
}

/**
 * How well a person matches what was typed: 0 their name starts with it, 1 a word of it does,
 * 2 it's in their name or NIP-05 address; undefined when it doesn't match. Nothing typed
 * matches everyone.
 */
export function matchRank(
  query: string,
  pubkey: string,
  profile?: NostrProfile
): number | undefined {
  const text = query.trim().toLowerCase();
  if (!text) return 0;
  const names = [profile?.display_name, profile?.name, profileName(pubkey, profile)]
    .filter((n): n is string => typeof n === 'string')
    .map((n) => n.toLowerCase());
  if (names.some((n) => n.startsWith(text))) return 0;
  if (names.some((n) => n.split(/\s+/).some((w) => w.startsWith(text)))) return 1;
  if (names.some((n) => n.includes(text))) return 2;
  if (profile?.nip05?.toLowerCase().includes(text)) return 2;
  return undefined;
}

/** The people of `pubkeys` matching `query`, best first; equal ones keep their order */
export function rankPeople(
  query: string,
  pubkeys: readonly string[],
  profiles: ReadonlyMap<string, NostrProfile>
): FoundProfile[] {
  return pubkeys
    .flatMap((pubkey, at) => {
      const profile = profiles.get(pubkey);
      const rank = matchRank(query, pubkey, profile);
      return rank === undefined ? [] : [{ pubkey, profile: profile ?? {}, rank, at }];
    })
    .sort((a, b) => a.rank - b.rank || a.at - b.at)
    .map(({ pubkey, profile }) => ({ pubkey, profile }));
}

/** Lists of people as one, each person once (where they first appear) */
export function mergePeople(...lists: readonly (readonly FoundProfile[])[]): FoundProfile[] {
  const seen = new Set<string>();
  return lists.flat().filter(({ pubkey }) => !seen.has(pubkey) && !!seen.add(pubkey));
}

/**
 * People the user knows matching `query`: `known`, then their follows. Quick after the first
 * time (lists and profiles are kept); nothing typed lists them all, up to `limit`.
 */
export async function nearPeople(
  query: string,
  sources: PeopleSources = {}
): Promise<FoundProfile[]> {
  const self = sources.self ?? knownPublicKey();
  const followed = self ? await fetchFollows(self, sources.relays) : [];
  const pubkeys = [...new Set([...(sources.known ?? []), ...followed])].filter((p) => p !== self);
  const profiles = await fetchProfiles(pubkeys, sources.relays ? { relays: sources.relays } : {});
  const known = new Set(sources.known ?? []);
  const ranked = rankPeople(query, pubkeys, profiles);
  // Among the matches, those the app knows come before follows
  return mergePeople(
    ranked.filter((p) => known.has(p.pubkey)),
    ranked
  ).slice(0, sources.limit ?? DEFAULT_LIMIT);
}

/** People for `query`: those the user knows (`nearPeople`), then found by name */
export async function findPeople(
  query: string,
  sources: PeopleSources = {}
): Promise<FoundProfile[]> {
  const [near, found] = await Promise.all([
    nearPeople(query, sources),
    searchProfiles(query, sources.searchRelays ? { relays: sources.searchRelays } : {}).catch(
      () => []
    ),
  ]);
  return mergePeople(near, found).slice(0, sources.limit ?? DEFAULT_LIMIT);
}

/** @internal for tests */
export const clearFollows = (): void => follows.clear();
