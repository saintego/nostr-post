import {
  type Chat,
  createChat,
  groupKeys,
  nip17Transport,
  textMessage,
  timeline,
} from '@nostr-post/chat';
import type { SignedEvent } from '@nostr-post/signer';
import * as nip44 from 'nostr-tools/nip44';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { type MarmotStorage, memoryStorage } from './storage';
import { installTestRelay } from './testRelay';
import { marmotTransport } from './transport';

const account = () => {
  const key = generateSecretKey();
  const signed: number[] = [];
  return {
    pubkey: getPublicKey(key),
    /** The kinds the account's signer signed */
    signed,
    storage: memoryStorage(),
    signer: {
      getPublicKey: async () => getPublicKey(key),
      signEvent: async (event: Parameters<typeof finalizeEvent>[0]) => {
        signed.push(event.kind);
        return finalizeEvent(event, key) as unknown as SignedEvent;
      },
      nip44: {
        encrypt: async (to: string, text: string) =>
          nip44.encrypt(text, nip44.getConversationKey(key, to)),
        decrypt: async (from: string, text: string) =>
          nip44.decrypt(text, nip44.getConversationKey(key, from)),
      },
    },
  };
};
type Account = ReturnType<typeof account>;

const start = (who: Account, storage: MarmotStorage = who.storage): Promise<Chat> =>
  createChat({
    signer: who.signer,
    transports: [marmotTransport({ storage: () => storage }), nip17Transport()],
  });

const unwrap = <T>(result: { success: true; data: T } | { success: false; error: Error }): T => {
  if (!result.success) throw result.error;
  return result.data;
};

describe('Marmot chats', () => {
  let relay: SignedEvent[] = [];
  beforeAll(() => {
    relay = installTestRelay();
  });

  it('carry messages both ways, without the signer for each, also after a restart', async () => {
    const [alice, bob] = [account(), account()];
    const [a, b] = [await start(alice), await start(bob)];
    await vi.waitFor(() => expect(relay.filter((e) => e.kind === 30443)).toHaveLength(2));
    expect(await a.choose([bob.pubkey])).toMatchObject({ type: 'use', transport: 'marmot' });

    const chat = unwrap(await a.create('marmot', { members: [bob.pubkey] }));
    expect([...chat.members].sort()).toEqual([alice.pubkey, bob.pubkey].sort());
    await vi.waitFor(async () => expect(await b.list()).toHaveLength(1), 10_000);

    const before = alice.signed.length;
    unwrap(await a.send(chat.id, textMessage('Hi from MLS')));
    await vi.waitFor(() => expect(b.messages(chat.id)).toHaveLength(1), 10_000);
    unwrap(await b.send(chat.id, textMessage('Hi back')));
    await vi.waitFor(() => expect(a.messages(chat.id)).toHaveLength(2), 10_000);
    expect(alice.signed.length).toBe(before);
    expect(JSON.stringify(relay)).not.toContain('Hi from MLS');

    // Members share a secret others don't have
    const secrets = await Promise.all([a, b].map((c) => c.exportSecret(chat.id, 'test')));
    expect(unwrap(secrets[0] as never)).toEqual(unwrap(secrets[1] as never));

    // Files open for members
    const data = new TextEncoder().encode('a photo');
    const file = unwrap(await a.prepareFile(chat.id, { data, name: 'p.jpg', type: 'image/jpeg' }));
    expect(new TextDecoder().decode(file.data)).not.toContain('a photo');
    const sent = unwrap(await a.send(chat.id, file.toMessage('https://blobs.example/x')));
    await vi.waitFor(() => expect(b.messages(chat.id).map((m) => m.id)).toContain(sent.id), 10_000);
    expect(b.attachments(sent)).toMatchObject([{ type: 'image/jpeg', name: 'p.jpg' }]);
    const opened = unwrap(await b.openFile(sent, file.data));
    expect(new TextDecoder().decode(opened)).toBe('a photo');

    // A restart keeps the group
    b.stop();
    const again = await start(bob);
    unwrap(await again.send(chat.id, textMessage('Back again')));
    await vi.waitFor(
      () => expect(timeline(a.messages(chat.id)).map((e) => e.text)).toContain('Back again'),
      10_000
    );
  }, 60_000);

  it("reach every device of the people in them, also the sender's own", async () => {
    const [alice, bob] = [account(), account()];
    const packages = () =>
      relay.filter((e) => e.kind === 30443 && [alice.pubkey, bob.pubkey].includes(e.pubkey));
    const a = await start(alice);
    const others = [
      await start(alice, memoryStorage()),
      await start(bob),
      await start(bob, memoryStorage()),
    ];
    await vi.waitFor(() => expect(packages()).toHaveLength(4), 10_000);
    const { id, members } = unwrap(await a.create('marmot', { members: [bob.pubkey] }));
    expect([...members].sort()).toEqual([alice.pubkey, bob.pubkey].sort());

    const texts = (chat: Chat) => timeline(chat.messages(id)).map((e) => e.text);
    for (const device of others) {
      await vi.waitFor(() => expect(device.conversation(id)).toBeDefined(), 10_000);
    }
    unwrap(await a.send(id, textMessage('To all of you')));
    for (const device of others) {
      await vi.waitFor(() => expect(texts(device)).toEqual(['To all of you']), 10_000);
    }
    // Any of them answers, and all read it
    unwrap(await (others[2] as Chat).send(id, textMessage('From the second phone')));
    for (const device of [a, ...others]) {
      await vi.waitFor(() => expect(texts(device)).toHaveLength(2), 10_000);
    }
    expect((await a.list())[0]?.conversation.members).toHaveLength(2);
  }, 60_000);

  it('hand out the keys of a private space, also to who joins later', async () => {
    const [alice, bob, carol] = [account(), account(), account()];
    const [a, b, c] = [await start(alice), await start(bob), await start(carol)];
    const people = [alice, bob, carol].map((p) => p.pubkey);
    await vi.waitFor(() => {
      const ready = relay.filter((e) => e.kind === 30443).map((e) => e.pubkey);
      expect(people.every((p) => ready.includes(p))).toBe(true);
    }, 10_000);
    const { id } = unwrap(await a.create('marmot', { members: [bob.pubkey] }));
    await vi.waitFor(() => expect(b.conversation(id)).toBeDefined(), 10_000);
    const [keysA, keysB] = [groupKeys(a, id), groupKeys(b, id)];
    expect((await keysB.rotate()).success).toBe(false);
    const first = unwrap(await keysA.rotate());
    await vi.waitFor(() => expect(keysB.ring()).toEqual([first]), 10_000);
    expect(timeline(b.messages(id))).toEqual([]);

    unwrap(await a.invite(id, carol.pubkey));
    await vi.waitFor(() => expect(c.conversation(id)).toBeDefined(), 10_000);
    const keysC = groupKeys(c, id);
    expect(keysC.ring()).toEqual([]);
    unwrap(await keysC.request());
    await vi.waitFor(() => expect(keysC.ring()).toEqual([first]), 10_000);

    // Someone left: the admin's app makes new keys, and the old ones still open what was written
    unwrap(await b.leave(id));
    await vi.waitFor(() => expect(keysC.ring().map((s) => s.generation)).toEqual([2, 1]), 20_000);
  }, 60_000);

  it('asks the user when someone has no Marmot, instead of going lower by itself', async () => {
    const [alice, carol] = [account(), account()];
    const a = await start(alice);
    // Carol has only a NIP-17 app
    const c = await createChat({ signer: carol.signer, transports: [nip17Transport()] });
    unwrap(await c.create('nip17', { members: [alice.pubkey] }));
    await c.send((await c.list())[0]?.conversation.id ?? '', textMessage('x'));
    const choice = await a.choose([carol.pubkey]);
    expect(choice).toMatchObject({
      type: 'needsChoice',
      best: 'marmot',
      missing: [carol.pubkey],
      alternatives: [{ id: 'nip17' }],
    });
  }, 30_000);
});
