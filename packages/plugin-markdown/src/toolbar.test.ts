import { describe, expect, it } from 'vitest';
import { MARKDOWN_FORMATS, shortcutFormat } from './format';
import { DEFAULT_MARKDOWN_TOOLBAR_MESSAGES, formatTitle, MARKDOWN_FORMAT_INFO } from './toolbar';

describe('the toolbar as data', () => {
  it('has an icon and a name for every format', () => {
    for (const format of MARKDOWN_FORMATS) {
      expect(MARKDOWN_FORMAT_INFO[format].icon).toBeTruthy();
      expect(DEFAULT_MARKDOWN_TOOLBAR_MESSAGES.formats[format]).toBeTruthy();
    }
  });

  it('shows the shortcuts that shortcutFormat reads', () => {
    const names = DEFAULT_MARKDOWN_TOOLBAR_MESSAGES.formats;
    expect(formatTitle('bold', names)).toBe('Bold (Ctrl+B)');
    expect(formatTitle('quote', names)).toBe('Quote');
    const key = { shiftKey: false, ctrlKey: true, metaKey: false };
    for (const format of MARKDOWN_FORMATS) {
      const shortcut = MARKDOWN_FORMAT_INFO[format].shortcut;
      if (!shortcut) continue;
      const last = shortcut.split('+').at(-1) ?? '';
      expect(shortcutFormat({ ...key, key: last, shiftKey: shortcut.includes('Shift') })).toBe(
        format
      );
    }
  });
});
