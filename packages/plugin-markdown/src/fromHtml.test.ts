// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { markdownFromHtml } from './fromHtml';
import { renderMarkdown } from './render';

const fromHtml = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return markdownFromHtml(div);
};

/** What the editor shows of a text (as it paints it: no new lines between tags) */
const roundTrip = (text: string): string =>
  fromHtml(
    renderMarkdown(text)
      .replace(/>\n+</g, '><')
      .replace(/<br>\n/g, '<br>')
  );

describe('markdownFromHtml', () => {
  it('gives back the Markdown the editor was shown', () => {
    for (const text of [
      '# Title\n\nSome **bold**, *italic*, ~~gone~~ and `code`.',
      '## Two\n\n### Three',
      '- one\n- two\n  - nested\n- three',
      '1. first\n2. second',
      '> quoted\n> more',
      'a [link](https://example.com) and ![alt](https://example.com/a.png)',
      'line one\nline two',
      'before\n\n---\n\nafter',
      '```\nconst a = 1;\n```',
      '| a | b |\n| --- | --- |\n| 1 | 2 |',
    ]) {
      expect(roundTrip(text)).toBe(text);
    }
  });

  it('reads what the browser makes while typing', () => {
    expect(fromHtml('hello <b>world</b>')).toBe('hello **world**');
    expect(fromHtml('one<div>two</div><div><br></div><div>four</div>')).toBe('one\ntwo\n\nfour');
    expect(fromHtml('<b>bold </b>text')).toBe('**bold** text');
    expect(fromHtml('<span style="font-weight: 700">heavy</span>')).toBe('**heavy**');
    expect(fromHtml('a&nbsp;&nbsp;b')).toBe('a  b');
    expect(fromHtml('<b></b>empty')).toBe('empty');
  });

  it('writes a mention chip as its URI', () => {
    expect(
      fromHtml('hi <span data-uri="nostr:npub1abc" contenteditable="false">@Alice</span>!')
    ).toBe('hi nostr:npub1abc!');
  });

  it('writes a bare link as its address', () => {
    expect(fromHtml('<a href="https://x.org">https://x.org</a>')).toBe('https://x.org');
  });
});
