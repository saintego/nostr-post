import { knownPublicKey } from '@nostr-post/signer';
import { browserOutbox } from './runner';

/**
 * How many of the user's posts and drafts wait on this device. 0 while the page doesn't know who
 * they are: showing a number never makes the signer ask.
 */
export async function waitingCount(): Promise<number> {
  const pubkey = knownPublicKey();
  const items = pubkey ? await browserOutbox().list(pubkey) : [];
  return items.filter((item) => item.state !== 'published').length;
}
