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
  | 'quote'
  | 'heading';

export interface MarkdownRun {
  text: string;
  marks: readonly MarkdownMark[];
}

const INLINE = new RegExp(
  [
    '`(?<code>[^`\\n]+)`',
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

function inline(text: string, marks: readonly MarkdownMark[]): MarkdownRun[] {
  const found = INLINE.exec(text);
  const groups = found?.groups;
  if (!found || !groups) return run(text, marks);
  const before = run(text.slice(0, found.index), marks);
  const after = inline(text.slice(found.index + found[0].length), marks);
  if (groups.label !== undefined && groups.url !== undefined) {
    return [...before, ...link(groups.label, groups.url, marks), ...after];
  }
  const [group, sign, mark] = PAIRS.find(([g]) => groups[g] !== undefined) ?? ['code', '`', 'code'];
  return [...before, ...pair(sign, groups[group] ?? '', [...marks, mark]), ...after];
}

const LINE_START = /^(\s*)(>\s?|[-*+]\s|\d+[.)]\s|#{1,6}\s)/;

function line(text: string): MarkdownRun[] {
  const start = LINE_START.exec(text);
  if (!start) return inline(text, []);
  const sign = start[0];
  const first = sign.trim()[0];
  const marks: MarkdownMark[] = first === '>' ? ['quote'] : first === '#' ? ['heading'] : [];
  return [...signed(sign, marks), ...inline(text.slice(sign.length), marks)];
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
