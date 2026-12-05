import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import { describe, expect, it } from 'vitest';
import { makeRumor } from './rumor';
import { messagesOf } from './sharedHistory';

const CHAT = 'marmot:1';
const account = generateSecretKey();
const browserKey = generateSecretKey();
const key = getPublicKey(browserKey);
const proofBy = (secretKey: Uint8Array, forKey = key) =>
  finalizeEvent(
    {
      kind: 30078,
      created_at: 1,
      tags: [['d', `nostr-post/chat-history-key/${forKey}`]],
      content: '',
    },
    secretKey
  );
const message = makeRumor(
  { kind: 9, created_at: 2, tags: [], content: 'Hi' },
  getPublicKey(account)
);
const page = { conversation: CHAT, proof: proofBy(account), messages: [message] };
const texts = (value: unknown, pubkey = key) =>
  messagesOf({ pubkey, value }, CHAT).map((m) => m.content);

describe('messages of a shared history', () => {
  it('reads what their author kept', () => {
    expect(texts(page)).toEqual(['Hi']);
  });

  it('refuses what someone else wrote in their name', () => {
    const other = generateSecretKey();
    // Their own proof, a proof for another key, a changed proof, none
    expect(texts({ ...page, proof: proofBy(other) })).toEqual([]);
    expect(texts(page, getPublicKey(other))).toEqual([]);
    const changed = { ...JSON.parse(JSON.stringify(proofBy(other))), pubkey: message.pubkey };
    expect(texts({ ...page, proof: changed })).toEqual([]);
    expect(texts({ ...page, proof: undefined })).toEqual([]);
  });

  it('refuses changed messages and those of another chat', () => {
    expect(texts({ ...page, messages: [{ ...message, content: 'Changed' }] })).toEqual([]);
    expect(texts({ ...page, conversation: 'marmot:2' })).toEqual([]);
  });
});
