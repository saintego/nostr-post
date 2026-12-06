import {
  type Chat,
  type ChatHistory,
  chatHistory,
  createChat,
  textMessage,
  timeline,
} from '@nostr-post/chat';
import { memorySettings } from '@nostr-post/local';
import { memoryRows } from '@nostr-post/local/private';
import type { SignedEvent } from '@nostr-post/signer';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { type MarmotStorage, memoryStorage } from './storage';
import { type TestAccount, testAccount, unwrap } from './testAccount';
import { installTestRelay } from './testRelay';
import { marmotTransport } from './transport';

const SLOW = { timeout: 15_000, interval: 50 };

/** What every device syncs with; removing a device's copy leaves it there */
const openRows = () => {
  const open = memoryRows(new Map());
  return async (keys: Parameters<typeof open>[0]) => ({ ...open(keys), remove: async () => {} });
};
const start = (who: TestAccount, storage: MarmotStorage = memoryStorage()): Promise<Chat> =>
  createChat({ signer: who.signer, transports: [marmotTransport({ storage: () => storage })] });
const keep = (chat: Chat, open: ReturnType<typeof openRows>): ChatHistory =>
  chatHistory(chat, { open, settings: memorySettings(), claimWaitMs: 50 });
const texts = (chat: Chat, id: string) =>
  timeline(chat.messages(id))
    .map((e) => e.text)
    .filter(Boolean);

describe('the history of a Marmot chat', () => {
  let relay: SignedEvent[] = [];
  beforeAll(() => {
    relay = installTestRelay();
  });
  const ready = (count: number, ...people: TestAccount[]) =>
    vi.waitFor(() => {
      const made = relay.filter(
        (e) => e.kind === 30443 && people.some((p) => p.pubkey === e.pubkey)
      );
      expect(made).toHaveLength(count);
    }, SLOW);

  it('comes back after signing out and in, with the keys; no one adds the device again', async () => {
    const [alice, bob] = [testAccount(), testAccount()];
    const open = openRows();
    const synced = memorySettings();
    const storage = memoryStorage();
    const [a, b] = [await start(alice), await start(bob, storage)];
    const history = keep(b, open);
    await history.setOwn(synced);
    await ready(2, alice, bob);
    const { id } = unwrap(await a.create('marmot', { members: [bob.pubkey] }));
    await vi.waitFor(() => expect(b.conversation(id)).toBeDefined(), SLOW);
    unwrap(await a.send(id, textMessage('Before')));
    await vi.waitFor(() => expect(texts(b, id)).toEqual(['Before']), SLOW);

    const signed = bob.signed.length;
    unwrap(await history.signOut());
    expect(bob.signed).toHaveLength(signed);
    expect(await storage('groups').keys()).toEqual([]);
    unwrap(await a.send(id, textMessage('While away')));

    const again = await start(bob);
    await keep(again, open).setOwn(synced);
    await vi.waitFor(() => expect(again.conversation(id)).toBeDefined(), SLOW);
    await vi.waitFor(() => expect(texts(again, id).sort()).toEqual(['Before', 'While away']), SLOW);
    unwrap(await again.send(id, textMessage('Back')));
    await vi.waitFor(() => expect(texts(a, id)).toContain('Back'), SLOW);

    // Another browser has the messages, not the keys: those were taken
    const other = await start(bob);
    await keep(other, open).setOwn(synced);
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    expect(other.conversation(id)).toBeUndefined();
  }, 60_000);

  it("stays in the browser when it can't be saved", async () => {
    const [alice, bob] = [testAccount(), testAccount()];
    const storage = memoryStorage();
    const [a, b] = [await start(alice), await start(bob, storage)];
    const open = openRows();
    const offline: typeof open = async (keys) => ({
      ...(await open(keys)),
      synced: async () => false,
    });
    const history = keep(b, offline);
    await history.setOwn(memorySettings());
    await ready(2, alice, bob);
    const { id } = unwrap(await a.create('marmot', { members: [bob.pubkey] }));
    await vi.waitFor(() => expect(b.conversation(id)).toBeDefined(), SLOW);
    expect((await history.signOut()).success).toBe(false);
    const again = await start(bob, storage);
    await vi.waitFor(() => expect(again.conversation(id)).toBeDefined(), SLOW);
  }, 60_000);

  it('is shared when an admin turns it on: people added later read it', async () => {
    const [alice, bob, carol] = [testAccount(), testAccount(), testAccount()];
    const open = openRows();
    const [a, b, c] = [await start(alice), await start(bob), await start(carol)];
    const [ha, hb, hc] = [keep(a, open), keep(b, open), keep(c, open)];
    await ready(3, alice, bob, carol);
    const { id } = unwrap(
      await a.create('marmot', { members: [bob.pubkey, carol.pubkey], title: 'Group' })
    );
    await vi.waitFor(() => expect(b.conversation(id)).toBeDefined(), SLOW);
    unwrap(await a.send(id, textMessage('Before it was on')));
    await vi.waitFor(() => expect(ha.shared(id)).toEqual({ canChange: true }), SLOW);
    await vi.waitFor(() => expect(hb.shared(id)).toEqual({ canChange: false }), SLOW);
    expect((await hb.setShared(id, true)).success).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    unwrap(await ha.setShared(id, true));
    await vi.waitFor(() => expect(hb.shared(id)?.since).toBeGreaterThan(0), SLOW);
    await vi.waitFor(() => expect(hc.shared(id)?.since).toBeGreaterThan(0), SLOW);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    unwrap(await a.send(id, textMessage('From Alice')));
    unwrap(await b.send(id, textMessage('From Bob')));

    const dave = testAccount();
    const d = await start(dave);
    keep(d, open);
    await ready(1, dave);
    unwrap(await a.invite(id, dave.pubkey));
    await vi.waitFor(() => expect(d.conversation(id)).toBeDefined(), SLOW);
    await vi.waitFor(() => expect(texts(d, id).sort()).toEqual(['From Alice', 'From Bob']), SLOW);
  }, 90_000);
});
