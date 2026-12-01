import type { SignedEvent } from '@nostr-post/signer';
import { describe, expect, it } from 'vitest';
import {
  applyBudget,
  budgetFromQuota,
  evictableIn,
  evictionPlan,
  isEvictable,
  overBudget,
} from './budget';
import { type CachedRecord, memoryCacheBackend } from './cacheBackend';
import { cacheStore } from './cacheStore';
import type { KeepCategory } from './keepPlan';

const MB = 1024 * 1024;

const record = (
  id: string,
  category: KeepCategory,
  size: number,
  usedAt: number,
  seenOn?: string[]
): CachedRecord => ({
  key: id,
  event: { id } as SignedEvent,
  category,
  size,
  usedAt,
  storedAt: 0,
  ...(seenOn ? { seenOn } : {}),
});

describe('budgetFromQuota', () => {
  it('takes a share of the quota, within bounds, split by category', () => {
    const fromBig = budgetFromQuota(100_000 * MB);
    expect(Object.values(fromBig).reduce((a, b) => (a ?? 0) + (b ?? 0), 0)).toBeCloseTo(
      200 * MB,
      -3
    );
    expect(fromBig.own).toBe(Math.floor(200 * MB * 0.3));
    const fromSmall = budgetFromQuota(50 * MB);
    expect(fromSmall.followed).toBe(Math.floor(20 * MB * 0.25));
    expect(budgetFromQuota(undefined).seen).toBe(Math.floor(50 * MB * 0.2));
    expect(budgetFromQuota(1000 * MB, { share: 0.05 }).own).toBe(Math.floor(50 * MB * 0.3));
  });
});

describe('eviction', () => {
  it('evicts least recently read first; own events only where two relays hold them', () => {
    const own = [
      record('only-here', 'own', 40, 1),
      record('one-relay', 'own', 40, 2, ['wss://a']),
      record('two-relays', 'own', 40, 3, ['wss://a', 'wss://b']),
    ];
    expect(own.map(isEvictable)).toEqual([false, false, true]);
    expect(evictionPlan(own, { count: 3, bytes: 120 }, 40).map((r) => r.key)).toEqual([
      'two-relays',
    ]);
    expect(evictableIn(own).map((r) => r.key)).toEqual(['two-relays']);
    const followed = [record('a', 'followed', 40, 1), record('b', 'followed', 40, 5)];
    expect(evictionPlan(followed, { count: 2, bytes: 80 }, 40).map((r) => r.key)).toEqual(['a']);
  });

  it('applies a budget to a cache, category by category', async () => {
    const backend = memoryCacheBackend();
    for (const r of [
      record('f-old', 'followed', 40, 1),
      record('f-new', 'followed', 40, 9),
      record('mine', 'own', 500, 1),
      record('seen', 'seen', 10, 1),
    ]) {
      await backend.put(r);
    }
    const store = cacheStore(backend, { plan: {} });
    const usage = await backend.usage();
    expect(usage.followed).toEqual({ count: 2, bytes: 80 });
    expect(overBudget(usage, { followed: 40, own: 100, seen: 100 })).toEqual(['own', 'followed']);
    expect(await applyBudget(store, { followed: 40, own: 100 })).toEqual({ count: 1, bytes: 40 });
    const left = await backend.leastRecentlyUsed('followed');
    expect(left.map((r) => r.key)).toEqual(['f-new']);
    expect((await backend.usage()).own.count).toBe(1);
  });
});
