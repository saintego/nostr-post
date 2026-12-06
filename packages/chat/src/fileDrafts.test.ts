import { describe, expect, it } from 'vitest';
import { withFiles } from './fileDrafts';
import { edit, textMessage } from './messages';

const imeta = (url: string) => ({ content: '', tags: [['imeta', `url ${url}`]] });
const kind15 = (url: string) => ({ kind: 15, content: url, tags: [['file-type', 'image/jpeg']] });

describe('a text with files', () => {
  it('is one message where file messages are text messages', () => {
    const [one, ...rest] = withFiles(textMessage('Look'), [imeta('a'), imeta('b')]);
    expect(rest).toEqual([]);
    expect(one).toEqual({
      content: 'Look',
      tags: [
        ['imeta', 'url a'],
        ['imeta', 'url b'],
      ],
    });
    expect(withFiles(undefined, [{ content: 'https://x', tags: [] }])).toEqual([
      { content: 'https://x', tags: [] },
    ]);
  });

  it('is the files, then the text, where each file is a message of its own', () => {
    const text = textMessage('Look');
    expect(withFiles(text, [kind15('a'), kind15('b')])).toEqual([kind15('a'), kind15('b'), text]);
  });

  it('never puts files into an edit', () => {
    const changed = edit({ id: 'x' }, 'fixed');
    expect(withFiles(changed, [imeta('a')])).toEqual([imeta('a'), changed]);
  });
});
