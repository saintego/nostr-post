import { describe, expect, it, vi } from 'vitest';
import { addKeptData, keptData, onKeptDataChange } from './keptData';

const usage = async () => ({ count: 1, bytes: 10 });

describe('kept data', () => {
  it('lists what apps keep until they take it off, and tells listeners', () => {
    const listener = vi.fn();
    const stop = onKeptDataChange(listener);
    const remove = addKeptData({ id: 'chats', label: 'Chats', usage });
    expect(keptData().map((d) => d.id)).toEqual(['chats']);
    remove();
    expect(keptData()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
  });

  it('replaces data of the same id; the replaced one no longer removes it', () => {
    const first = addKeptData({ id: 'x', label: 'First', usage });
    const second = addKeptData({ id: 'x', label: 'Second', usage });
    first();
    expect(keptData().map((d) => d.label)).toEqual(['Second']);
    second();
    expect(keptData()).toEqual([]);
  });
});
