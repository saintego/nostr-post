import { describe, expect, it } from 'vitest';
import { markdownRuns, markdownText } from './marks';

const show = (text: string) =>
  markdownRuns(text).map(({ text, marks }) => (marks.length ? `${text}:${marks.join('+')}` : text));

describe('Markdown runs', () => {
  it('are the text again, signs included', () => {
    const text =
      '# Hi\n> **so** _very_ `x` ~~no~~ [a](https://b.c)\n- one\n```\n**not**\n```\nend*';
    expect(
      markdownRuns(text)
        .map((r) => r.text)
        .join('')
    ).toBe(text);
  });

  it('mark what each part looks like', () => {
    expect(show('a **b _c_** d')).toEqual([
      'a ',
      '**:bold+sign',
      'b :bold',
      '_:bold+italic+sign',
      'c:bold+italic',
      '_:bold+italic+sign',
      '**:bold+sign',
      ' d',
    ]);
    expect(show('`**x**`')).toEqual(['`:code+sign', '**x**:code', '`:code+sign']);
    expect(show('[a](u)')).toEqual([
      '[:link+sign',
      'a:link',
      '](:link+sign',
      'u:url+sign',
      '):link+sign',
    ]);
  });

  it('leave alone what is no format', () => {
    expect(show('2 * 3 * 4')).toEqual(['2 * 3 * 4']);
    expect(show('snake_case_name')).toEqual(['snake_case_name']);
    expect(show('** x **')).toEqual(['** x **']);
  });

  it('mark lines: quotes, lists, headings and code blocks', () => {
    expect(show('> hi')).toEqual(['> :quote+sign', 'hi:quote']);
    expect(show('- hi')).toEqual(['- :item+bullet+sign', 'hi:item']);
    expect(show('2. **hi**')).toEqual([
      '2. :item+bullet+sign',
      '**:item+bold+sign',
      'hi:item+bold',
      '**:item+bold+sign',
    ]);
    expect(show('```\n_a_\n```')).toEqual([
      '```:code+sign',
      '\n',
      '_a_:code',
      '\n',
      '```:code+sign',
    ]);
  });

  it('mark heading levels, images and rules', () => {
    expect(show('# a')).toEqual(['# :heading+h1+sign', 'a:heading+h1']);
    expect(show('### a')).toEqual(['### :heading+h3+sign', 'a:heading+h3']);
    expect(show('#### a')).toEqual(['#### :heading+sign', 'a:heading']);
    expect(show('![cat](u)')).toEqual([
      '![:image+sign',
      'cat:image',
      '](:image+sign',
      'u:url+sign',
      '):image+sign',
    ]);
    expect(show('---')).toEqual(['---:rule+sign']);
    expect(show('* * *')).toEqual(['* * *:rule+sign']);
    expect(show('- -')).toEqual(['- :item+bullet+sign', '-:item']);
  });

  it('mark mentions as one run', () => {
    const npub = `npub1${'q'.repeat(58)}`;
    expect(show(`hi nostr:${npub} **x**`)).toEqual([
      'hi ',
      `nostr:${npub}:mention`,
      ' ',
      '**:bold+sign',
      'x:bold',
      '**:bold+sign',
    ]);
  });
});

describe('markdownText', () => {
  it('is the text without its signs', () => {
    expect(
      markdownText(
        '# Title\n\nHello **world** [here](https://x.org) ![a cat](https://x.org/c.png)\n- one\n> quoted'
      )
    ).toBe('Title\n\nHello world here a cat\none\nquoted');
    expect(markdownText('hi nostr:npub1abc and `code`')).toBe('hi nostr:npub1abc and code');
  });
});
