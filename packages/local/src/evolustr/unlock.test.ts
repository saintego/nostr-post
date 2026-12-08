import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import type { SyncState } from './evolustrSync';

/** The client's answer to unlock, set per test */
const client = vi.hoisted(() => ({
  unlock: (() => Promise.resolve({ ok: true })) as () => Promise<unknown>,
}));

vi.mock('./open', () => ({
  openEvolustr: () => ({
    ok: true,
    client: {
      connect: async () => ({
        ok: true,
        value: { state: 'needsUserAction', action: 'signerUnlock' },
      }),
      unlock: () => client.unlock(),
      logout: async () => {},
      status: () => null,
    },
    evolu: () => null,
    onOtherTab: () => {},
    onStep: () => {},
    onFailure: () => {},
  }),
}));

const { startEvolustrSync } = await import('./evolustrSync');

const waiting = async () => {
  const sync = startEvolustrSync({ outbox: false });
  await sync.turnOn();
  expect(sync.state()).toMatchObject({ state: 'needsUserAction' });
  const seen: SyncState['state'][] = [];
  sync.subscribe((s) => seen.push(s.state));
  return { sync, seen };
};

describe('unlocking sync (#600)', () => {
  it('says it is connecting while the signer answers', async () => {
    let answer: (value: unknown) => void = () => {};
    client.unlock = () => new Promise((done) => (answer = done));
    const { sync, seen } = await waiting();
    const unlocking = sync.unlock();
    expect(sync.state()).toMatchObject({ state: 'connecting' });
    answer({ ok: false, error: { message: 'Rejected' } });
    await unlocking;
    expect(sync.state()).toEqual({ state: 'error', message: 'Rejected' });
    expect(seen).toEqual(['connecting', 'error']);
  });

  it('says an error when the unlock throws, instead of nothing', async () => {
    client.unlock = () => Promise.reject(new Error('The popup was blocked'));
    const { sync } = await waiting();
    await sync.unlock();
    expect(sync.state()).toEqual({ state: 'error', message: 'The popup was blocked' });
  });
});
