/**
 * Drafts synced between the user's devices through evolustr, once they turn it on (the Outbox
 * page). Started before the outbox is first used, so its drafts go through sync. Signed gigs
 * waiting for their poster stay on the device that has the poster.
 */

import { startEvolustrSync } from '@nostr-post/local/evolustr';

export const sync = startEvolustrSync({ gateways: ['nsite.lol'] });
