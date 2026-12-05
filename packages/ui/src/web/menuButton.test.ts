import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', { define: () => undefined, get: () => undefined });
const { menuPlace } = await import('./menuButton');

const at = (left: number, top: number) => ({ left, top, right: left + 40, bottom: top + 40 });

describe('menuPlace', () => {
  it('opens into the window, from any corner', () => {
    expect(menuPlace(at(940, 10), 1000, 800)).toMatch(/^top: 54px; right: 20px/);
    expect(menuPlace(at(10, 10), 1000, 800)).toMatch(/^top: 54px; left: 10px/);
    expect(menuPlace(at(10, 750), 1000, 800)).toMatch(/^bottom: 54px; left: 10px/);
  });
});
