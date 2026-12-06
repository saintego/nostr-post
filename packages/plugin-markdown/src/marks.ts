/**
 * Markdown as runs of text with what they look like, for an editor that formats as the user
 * types. The runs together are the text, signs included: the editor shows them faint, so the
 * text, the caret and undo stay plain Markdown. It follows markdown-it closely, not exactly.
 */

export type MarkdownMark =
  | 'sign'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'link'
  | 'url'
  | 'image'
  | 'quote'
  | 'heading'
  | 'h1'
  | 'h2'
  | 'h3'
  /** Every run of a list item's line; the editor makes the line a block with a hanging indent */
  | 'item'
  | 'bullet'
  | 'rule'
  /** A person: `nostr:npub1…` or `nostr:nprofile1…` (NIP-27); editors show their name */
  | 'mention';

export interface MarkdownRun {
  text: string;
  marks: readonly MarkdownMark[];
}

const INLINE = new RegExp(
  [
    '`(?<code>[^`\\n]+)`',
    'nostr:(?<mention>(?:npub1|nprofile1)[a-z0-9]+)',
    '!\\[(?<alt>[^\\]\\n]*)\\]\\((?<src>[^)\\s]+)\\)',
    '\\[(?<label>[^\\]\\n]+)\\]\\((?<url>[^)\\s]+)\\)',
    '\\*\\*(?=\\S)(?<bold>.+?)(?<=\\S)\\*\\*',
    '__(?=\\S)(?<bold2>.+?)(?<=\\S)__',
    '~~(?=\\S)(?<strike>.+?)(?<=\\S)~~',
    '(?<![\\w*])\\*(?=[^\\s*])(?<italic>.+?)(?<=[^\\s*])\\*(?![\\w*])',
    '(?<![\\w_])_(?=[^\\s_])(?<italic2>.+?)(?<=[^\\s_])_(?![\\w_])',
  ].join('|')
);

/** The formats a pair of signs makes: the regex group, the sign and the mark */
const PAIRS: ReadonlyArray<[string, string, MarkdownMark]> = [
  ['code', '`', 'code'],
  ['bold', '**', 'bold'],
  ['bold2', '__', 'bold'],
  ['strike', '~~', 'strike'],
  ['italic', '*', 'italic'],
  ['italic2', '_', 'italic'],
];

const run = (text: string, marks: readonly MarkdownMark[]): MarkdownRun[] =>
  text ? [{ text, marks }] : [];

const signed = (text: string, marks: readonly MarkdownMark[]): MarkdownRun[] =>
  run(text, [...marks, 'sign']);

const pair = (sign: string, inner: string, marks: readonly MarkdownMark[]): MarkdownRun[] => [
  ...signed(sign, marks),
  // Nothing is formatted inside code
  ...(marks.includes('code') ? run(inner, marks) : inline(inner, marks)),
  ...signed(sign, marks),
];

const link = (label: string, url: string, marks: readonly MarkdownMark[]): MarkdownRun[] => {
  const linked: MarkdownMark[] = [...marks, 'link'];
  return [
    ...signed('[', linked),
    ...inline(label, linked),
    ...signed('](', linked),
    ...run(url, [...marks, 'url', 'sign']),
    ...signed(')', linked),
  ];
};

const image = (alt: string, src: string, marks: readonly MarkdownMark[]): MarkdownRun[] => {
  const shown: MarkdownMark[] = [...marks, 'image'];
  return [
    ...signed('![', shown),
    ...run(alt, shown),
    ...signed('](', shown),
    ...run(src, [...marks, 'url', 'sign']),
    ...signed(')', shown),
  ];
};

function inline(text: string, marks: readonly MarkdownMark[]): MarkdownRun[] {
  const found = INLINE.exec(text);
  const groups = found?.groups;
  if (!found || !groups) return run(text, marks);
  const before = run(text.slice(0, found.index), marks);
  const after = inline(text.slice(found.index + found[0].length), marks);
  if (groups.mention !== undefined) {
    return [...before, ...run(found[0], [...marks, 'mention']), ...after];
  }
  if (groups.alt !== undefined && groups.src !== undefined) {
    return [...before, ...image(groups.alt, groups.src, marks), ...after];
  }
  if (groups.label !== undefined && groups.url !== undefined) {
    return [...before, ...link(groups.label, groups.url, marks), ...after];
  }
  const [group, sign, mark] = PAIRS.find(([g]) => groups[g] !== undefined) ?? ['code', '`', 'code'];
  return [...before, ...pair(sign, groups[group] ?? '', [...marks, mark]), ...after];
}

const LINE_START = /^(\s*)(>\s?|[-*+]\s|\d+[.)]\s|#{1,6}\s)/;
const RULE = /^ {0,3}([-*_])( *\1){2,} *$/;

/** The marks a line's start gives: a quote, a list item, or a heading and its level */
function lineMarks(sign: string): MarkdownMark[] {
  const first = sign.trim()[0];
  if (first === '>') return ['quote'];
  if (first === '#') {
    const level = sign.trim().length;
    return level <= 3 ? ['heading', `h${level}` as MarkdownMark] : ['heading'];
  }
  return ['item'];
}

function line(text: string): MarkdownRun[] {
  if (RULE.test(text)) return signed(text, ['rule']);
  const start = LINE_START.exec(text);
  if (!start) return inline(text, []);
  const sign = start[0];
  const marks = lineMarks(sign);
  const signMarks: MarkdownMark[] = marks.includes('item') ? [...marks, 'bullet'] : marks;
  return [...signed(sign, signMarks), ...inline(text.slice(sign.length), marks)];
}

/** The runs of a Markdown text; joined, they are the text again */
export function markdownRuns(text: string): MarkdownRun[] {
  const runs: MarkdownRun[] = [];
  let fenced = false;
  const lines = text.split('\n');
  lines.forEach((l, i) => {
    if (/^\s*```/.test(l)) {
      runs.push(...signed(l, ['code']));
      fenced = !fenced;
    } else {
      runs.push(...(fenced ? run(l, ['code']) : line(l)));
    }
    if (i < lines.length - 1) runs.push({ text: '\n', marks: [] });
  });
  return runs;
}

/**
 * The text without its Markdown signs, for a preview or a notification: `**Hello**` is `Hello`,
 * a link its label, a picture its description, a list item its text; lines stay
 */
export const markdownText = (text: string): string =>
  markdownRuns(text)
    .filter(({ marks }) => !marks.includes('sign'))
    .map(({ text }) => text)
    .join('');
