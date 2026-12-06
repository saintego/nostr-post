import { describe, expect, it } from 'vitest';
import { formatMarkdown, type MarkdownEdit, shortcutFormat } from './format';

/** `|` marks the selection's start and end, as in `a |b| c` */
const at = (marked: string): MarkdownEdit => {
  const start = marked.indexOf('|');
  const end = marked.indexOf('|', start + 1) - 1;
  return { text: marked.replaceAll('|', ''), start, end: Math.max(end, start) };
};
const show = ({ text, start, end }: MarkdownEdit): string =>
  `${text.slice(0, start)}|${text.slice(start, end)}|${text.slice(end)}`;

describe('formatting Markdown', () => {
  it('wraps the selection, and unwraps it again', () => {
    const bold = formatMarkdown(at('say |hi| now'), 'bold');
    expect(show(bold)).toBe('say **|hi|** now');
    expect(show(formatMarkdown(bold, 'bold'))).toBe('say |hi| now');
    expect(show(formatMarkdown(at('say |**hi**| now'), 'bold'))).toBe('say |hi| now');
    expect(show(formatMarkdown(at('|x|'), 'strike'))).toBe('~~|x|~~');
  });

  it('puts the cursor between the signs when nothing is selected', () => {
    expect(show(formatMarkdown(at('a ||'), 'italic'))).toBe('a _||_');
  });

  it('makes code over several lines a block', () => {
    expect(formatMarkdown(at('|a\nb|'), 'code').text).toBe('\n```\na\nb\n```\n');
  });

  it('quotes and lists every line the selection touches, or none', () => {
    const list = formatMarkdown(at('one\nt|wo\nthr|ee'), 'list');
    expect(list.text).toBe('one\n- two\n- three');
    expect(formatMarkdown(list, 'list').text).toBe('one\ntwo\nthree');
    expect(show(formatMarkdown(at('|hi|'), 'quote'))).toBe('> |hi|');
  });

  it('makes lines headings, changes their level, and takes it away', () => {
    expect(show(formatMarkdown(at('h||i'), 'h2'))).toBe('## h||i');
    expect(show(formatMarkdown(at('# h||i'), 'h3'))).toBe('### h||i');
    expect(show(formatMarkdown(at('## h||i'), 'h2'))).toBe('h||i');
  });

  it('numbers lines, and turns one list style into the other', () => {
    expect(formatMarkdown(at('|a\nb|'), 'numbered').text).toBe('1. a\n2. b');
    expect(formatMarkdown(at('|- a\n- b|'), 'numbered').text).toBe('1. a\n2. b');
    expect(formatMarkdown(at('|1. a|'), 'list').text).toBe('- a');
  });

  it('puts a rule on a line of its own', () => {
    expect(show(formatMarkdown(at('ab||'), 'rule'))).toBe('ab\n---\n||');
  });

  it('links the selection, with the address selected to type', () => {
    expect(show(formatMarkdown(at('see |docs|'), 'link'))).toBe('see [docs](|https://|)');
    expect(show(formatMarkdown(at('|https://x.org|'), 'link'))).toBe('[||](https://x.org)');
  });

  it('knows the shortcuts', () => {
    const key = (k: string, shiftKey = false) => ({
      key: k,
      shiftKey,
      ctrlKey: true,
      metaKey: false,
    });
    expect(shortcutFormat(key('b'))).toBe('bold');
    expect(shortcutFormat(key('X', true))).toBe('strike');
    expect(shortcutFormat(key('v'))).toBeUndefined();
    expect(shortcutFormat({ ...key('b'), ctrlKey: false })).toBeUndefined();
  });
});
