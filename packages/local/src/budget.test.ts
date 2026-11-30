import type { SignedEvent } from '@nostr-post/signer';
import { describe, expect, it } from 'vitest';
import { applyBudget, evictionPlan, recordsIn, usageByCategory } from './budget';
import { type CachedRecord, cacheStore, memoryCacheBackend } from './cacheStore';
import type { KeepCategory } from './keepPlan';

const record = (
  id: string,
  category: KeepCategory,
  size: number,
  usedAt: number,
  storedAt = 0
): CachedRecord => ({
  key: id,
  event: { id } as SignedEvent,
  category,
  size,
  usedAt,
  storedAt,
});

const records = [
  record('own1', 'own', 500, 1),
  record('f-old', 'followed', 40, 1),
  record('f-mid', 'followed', 40, 5, 1),
  record('f-mid2', 'followed', 40, 5, 0),
  record('f-new', 'followed', 40, 9),
  record('seen', 'seen', 10, 1),
];

describe('storage budget', () => {
  it('counts events and bytes per category', () => {
    const usage = usageByCategory(records);
    expect(usage.own).toEqual({ count: 1, bytes: 500 });
    expect(usage.followed).toEqual({ count: 4, bytes: 160 });
    expect(usage.conversation).toEqual({ count: 0, bytes: 0 });
  });

  it('evicts least recently read first, never own events', () => {
    const plan = evictionPlan(records, { own: 0, followed: 80, seen: 100 });
    expect(plan.map((r) => r.key)).toEqual(['f-old', 'f-mid2']);
    expect(recordsIn(records, 'own')).toEqual([]);
    expect(recordsIn(records, 'seen').map((r) => r.key)).toEqual(['seen']);
  });

  it('applies a budget to a cache', async () => {
    const backend = memoryCacheBackend();
    for (const r of records) await backend.put(r);
    const store = cacheStore(backend, { plan: {} });
    expect(await applyBudget(store, { followed: 40 })).toEqual({ count: 3, bytes: 120 });
    expect((await backend.all()).map((r) => r.key).sort()).toEqual(['f-new', 'own1', 'seen']);
  });
});
