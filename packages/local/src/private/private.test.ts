import type { SignedEvent } from '@nostr-post/signer';
import { finalizeEvent, generateSecretKey } from 'nostr-tools/pure';
import { describe, expect, it, vi } from 'vitest';
import { fail, ok } from '../store';
import {
  currentSecret,
  type GenerationSecret,
  generationKeys,
  type KeyRing,
  mergeRings,
  type SpaceKeyProvider,
  toHex,
} from './keys';
import { memoryRows, sharedStore } from './sharedStore';
import { unwrapEvent, wrapEvent } from './wrap';

const secret = (generation: number, fill: string, createdAt = generation): GenerationSecret => ({
  generation,
  secret: fill.repeat(64),
  createdAt,
  id: fill,
});

const author = generateSecretKey();
const sign = (
  template: { kind?: number; created_at?: number; tags?: string[][]; content?: string },
  key = author
): SignedEvent =>
  JSON.parse(
    JSON.stringify(
      finalizeEvent({ kind: 1, created_at: 100, tags: [], content: '', ...template }, key)
    )
  );

/** Keys a test hands out itself */
const testKeys = (first: KeyRing) => {
  let ring = first;
  const listeners = new Set<() => void>();
  const provider: SpaceKeyProvider = {
    ring: () => ring,
    canRotate: () => false,
    rotate: async () => fail('no'),
    request: async () => ok(undefined),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return {
    provider,
    add: (next: GenerationSecret) => {
      ring = mergeRings(ring, [next]);
      for (const listener of listeners) listener();
    },
  };
};

const data = <T>(result: { success: true; data: T } | { success: false; error: Error }): T => {
  if (!result.success) throw result.error;
  return result.data;
};

describe('keys', () => {
  it('are derived the same on every device (test vectors)', async () => {
    const keys = await generationKeys(secret(1, 'a'));
    expect({
      content: toHex(keys.contentKey),
      wrapper: toHex(keys.wrapperKey),
      owner: toHex(keys.ownerSecret),
    }).toMatchInlineSnapshot(`
      {
        "content": "2b3a65fddca3adeb3beb3740d36f2ebe6b987ac6f500d04f15e6a7685c077e56",
        "owner": "491ee012e41c94b97f7314cd6c81922260294410b8d9fbf4831d8a31605cf0d3",
        "wrapper": "7a04543d8fbcdc85deea0e220aaafc00b4952ee249c304016abb9a27c44e61c7",
      }
    `);
  });

  it('of two admins at once: everyone takes the one made first', () => {
    const [a, b] = [secret(2, 'a', 20), secret(2, 'b', 10)];
    expect(data(currentSecret([secret(1, 'c'), a, b])).id).toBe('b');
    expect(mergeRings([a], [b, a])).toEqual([b, a]);
  });
});

describe('wrapped events', () => {
  it('have the same format everywhere (test vector)', async () => {
    const inner: SignedEvent = JSON.parse(
      JSON.stringify(
        finalizeEvent(
          { kind: 1, created_at: 1, tags: [['-']], content: 'secret' },
          new Uint8Array(32).fill(1)
        )
      )
    );
    const keys = await generationKeys(secret(1, 'a'));
    const wrapper = data(await wrapEvent(inner, keys, { nonce: new Uint8Array(32).fill(2) }));
    const { pubkey, kind, tags, content } = wrapper;
    expect({ pubkey, kind, tags, start: content.slice(0, 80) }).toMatchInlineSnapshot(`
      {
        "kind": 30078,
        "pubkey": "2e2414b2e764b7193d4d7c765a93518712640531cc7971d7fe88c4b143af0152",
        "start": "{"v":1,"g":1,"c":"AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICVZ1gMCoHSM3UnKLexu",
        "tags": [
          [
            "d",
            "nostr-post/private/8d3fcd6f1af0c65c493d6156f946eb1b",
          ],
        ],
      }
    `);
    expect(data(unwrapEvent(wrapper, [keys])).content).toBe('secret');
  });

  it('show nothing of the event; only its keys open it', async () => {
    const keys = await generationKeys(secret(1, 'a'));
    const inner = sign({ content: 'hello', tags: [['-'], ['t', 'topic']] });
    const wrapper = data(await wrapEvent(inner, keys));
    expect(JSON.stringify(wrapper)).not.toMatch(/hello|topic/);
    expect(JSON.stringify(wrapper)).not.toContain(inner.pubkey);
    expect(data(unwrapEvent(wrapper, [keys]))).toEqual(inner);
    expect(unwrapEvent(wrapper, [await generationKeys(secret(1, 'b'))]).success).toBe(false);
  });

  it('need the "-" tag, and an event its author signed', async () => {
    const keys = await generationKeys(secret(1, 'a'));
    expect((await wrapEvent(sign({}), keys)).success).toBe(false);
    const forged = { ...sign({ tags: [['-']] }), content: 'changed' };
    expect(unwrapEvent(data(await wrapEvent(forged, keys)), [keys]).success).toBe(false);
  });
});

describe('a shared store', () => {
  it('is read by every member, newest versions only', async () => {
    const shared = new Map();
    const { provider } = testKeys([secret(1, 'a')]);
    const member = () => sharedStore({ name: 's', keys: provider, open: memoryRows(shared) });
    const [a, b] = [member(), member()];
    const at = (created_at: number, content: string) =>
      sign({ kind: 30023, created_at, content, tags: [['d', 'x'], ['-']] });
    data(await a.publish(at(10, 'new')));
    data(await b.publish(at(5, 'old')));
    expect(data(await b.query([{ kinds: [30023] }])).map((e) => e.content)).toEqual(['new']);
  });

  it('moves to the new keys when they change, with what was written late to the old ones', async () => {
    const shared = new Map();
    const keys = testKeys([secret(1, 'a')]);
    const store = sharedStore({ name: 's', keys: keys.provider, open: memoryRows(shared) });
    data(await store.publish(sign({ content: 'before', tags: [['-']] })));
    keys.add(secret(2, 'b'));
    const newcomer = sharedStore({
      name: 'n',
      keys: testKeys([secret(2, 'b')]).provider,
      open: memoryRows(shared),
    });
    await vi.waitFor(async () =>
      expect(data(await newcomer.query([{}])).map((e) => e.content)).toEqual(['before'])
    );
  });

  it('gives its subscribers new events only, and refuses readers', async () => {
    const { provider } = testKeys([secret(1, 'a')]);
    const open = memoryRows(new Map());
    const store = sharedStore({ name: 's', keys: provider, open });
    data(await store.publish(sign({ content: '1', tags: [['-']] })));
    const got: string[] = [];
    store.subscribe([{}], (event) => got.push(event.content));
    await new Promise((resolve) => setTimeout(resolve, 50));
    data(await store.publish(sign({ content: '2', tags: [['-']] })));
    await vi.waitFor(() => expect(got).toEqual(['2']));
    const reader = sharedStore({ name: 'r', keys: provider, open, readonly: true });
    expect((await reader.publish(sign({ tags: [['-']] }))).success).toBe(false);
  });
});
