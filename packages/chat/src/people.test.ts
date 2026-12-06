import { encodeNpub } from '@nostr-post/core/nip19';
import { describe, expect, it } from 'vitest';
import { withNames } from './people';

describe('a text with names', () => {
  it('shows mentions as names, and leaves the rest', () => {
    const pubkey = 'a'.repeat(64);
    const npub = encodeNpub(pubkey) ?? '';
    expect(withNames(`hi nostr:${npub}!`)).toBe(`hi @${npub.slice(0, 12)}…!`);
    expect(withNames('nostr:npub1nothing and npub1alone')).toBe(
      'nostr:npub1nothing and npub1alone'
    );
  });
});
