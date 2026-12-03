import { describe, expect, it } from 'vitest';
import { precachePlan } from './precache';

describe('precachePlan', () => {
  it('serves a hand-versioned shell from the network first (no byContent)', () => {
    const plan = precachePlan(['index.html', 'app.js'], 'v4', 'demo');
    expect(plan).toEqual({
      cacheName: 'nostr-post-pwa:demo:v4',
      urls: ['./', 'index.html', 'app.js'],
    });
    expect(plan.byContent).toBeUndefined();
  });

  it('marks a version that is the files’ hash', () => {
    expect(precachePlan(['./', 'a-1f2e.js'], 'abc123', 'demo', { byContent: true })).toEqual({
      cacheName: 'nostr-post-pwa:demo:abc123',
      urls: ['./', 'a-1f2e.js'],
      byContent: true,
    });
  });
});
