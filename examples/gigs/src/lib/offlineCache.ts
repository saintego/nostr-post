/**
 * The app's offline cache: what the user reads is kept on the device (their own events, what they
 * answered, the people they follow). Their own gigs and answers load ahead on wifi, so My gigs
 * works offline; nothing else is downloaded ahead.
 */

import { startOfflineCache } from '@nostr-post/local/idb';

/** Gigs (date and time events) and answers to them (RSVPs) */
const GIG_KINDS = [31922, 31923, 31925];

export const offlineCache = startOfflineCache({ precache: { kinds: GIG_KINDS } });
