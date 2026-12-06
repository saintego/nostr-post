/**
 * Formatting in a Markdown text box: wraps the selection in the signs of a format, or takes them
 * away when they are already there. Pure: the caller puts the text and the selection back.
 */

export type MarkdownFormat =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'quote'
  | 'list'
  | 'numbered'
  | 'link'
  | 'rule';

/** Every format, in toolbar order */
export const MARKDOWN_FORMATS: readonly MarkdownFormat[] = [
  'bold',
  'italic',
  'strike',
  'code',
  'h1',
  'h2',
  'h3',
  'quote',
  'list',
  'numbered',
  'link',
  'rule',
];

/** A text and its selection */
export interface MarkdownEdit {
  text: string;
  start: number;
  end: number;
}

const SIGNS: Partial<Record<MarkdownFormat, string>> = {
  bold: '**',
  italic: '_',
  strike: '~~',
  code: '`',
};
/**
 * Signs at a line's start: the one a format adds (by the line's number), the same format's sign
 * (all lines have it: it's taken away), and the signs of its kind that it replaces (a heading's
 * level, a list's style)
 */
interface LineSign {
  add: (index: number) => string;
  same: RegExp;
  kind: RegExp;
}
const HEADING = /^#{1,6} /;
const LIST = /^([-*+]|\d+[.)]) /;
const heading = (level: number): LineSign => ({
  add: () => `${'#'.repeat(level)} `,
  same: new RegExp(`^#{${level}} `),
  kind: HEADING,
});
const LINE_SIGNS: Partial<Record<MarkdownFormat, LineSign>> = {
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  quote: { add: () => '> ', same: /^> ?/, kind: /^> ?/ },
  list: { add: () => '- ', same: /^[-*+] /, kind: LIST },
  numbered: { add: (i) => `${i + 1}. `, same: /^\d+[.)] /, kind: LIST },
};
const URL_HINT = 'https://';

/** Ctrl/⌘ with these keys: B, I, E (code), K (link), Shift X (strikethrough) */
export function shortcutFormat(key: {
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): MarkdownFormat | undefined {
  if (!key.ctrlKey && !key.metaKey) return undefined;
  const k = key.key.toLowerCase();
  if (key.shiftKey) return k === 'x' ? 'strike' : undefined;
  return ({ b: 'bold', i: 'italic', e: 'code', k: 'link' } as const)[k as 'b'];
}

const wrap = ({ text, start, end }: MarkdownEdit, sign: string): MarkdownEdit => {
  const selected = text.slice(start, end);
  const n = sign.length;
  // Signs just outside the selection, or as its ends: take them away
  if (text.slice(start - n, start) === sign && text.slice(end, end + n) === sign) {
    return {
      text: text.slice(0, start - n) + selected + text.slice(end + n),
      start: start - n,
      end: end - n,
    };
  }
  if (selected.length >= 2 * n && selected.startsWith(sign) && selected.endsWith(sign)) {
    const inner = selected.slice(n, -n);
    return {
      text: text.slice(0, start) + inner + text.slice(end),
      start,
      end: start + inner.length,
    };
  }
  return {
    text: text.slice(0, start) + sign + selected + sign + text.slice(end),
    start: start + n,
    end: end + n,
  };
};

/** Each line the selection touches gets the sign at its start; none of them, when all had it */
const prefixLines = ({ text, start, end }: MarkdownEdit, sign: LineSign): MarkdownEdit => {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const next = text.indexOf('\n', end);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  const remove = lines.every((line) => sign.same.test(line));
  const changed = lines.map((line, i) =>
    remove ? line.replace(sign.kind, '') : sign.add(i) + line.replace(sign.kind, '')
  );
  const joined = changed.join('\n');
  // The caret moves with its line's start
  const shift = (changed[0]?.length ?? 0) - (lines[0]?.length ?? 0);
  return {
    text: text.slice(0, from) + joined + text.slice(to),
    start: Math.max(from, start + shift),
    end: from + joined.length - (to - end),
  };
};

/** A rule on a line of its own where the selection ends; the caret after it */
const rule = ({ text, end }: MarkdownEdit): MarkdownEdit => {
  const before = end > 0 && text[end - 1] !== '\n' ? '\n' : '';
  const inserted = `${before}---\n`;
  const at = end + inserted.length;
  return { text: text.slice(0, end) + inserted + text.slice(end), start: at, end: at };
};

const link = ({ text, start, end }: MarkdownEdit): MarkdownEdit => {
  const selected = text.slice(start, end);
  // A selected address becomes the link; else the selection is its text, and the address is to type
  if (/^https?:\/\/\S+$/.test(selected)) {
    const made = `[](${selected})`;
    return {
      text: text.slice(0, start) + made + text.slice(end),
      start: start + 1,
      end: start + 1,
    };
  }
  const before = `[${selected}](`;
  const at = start + before.length;
  return {
    text: `${text.slice(0, start)}${before}${URL_HINT})${text.slice(end)}`,
    start: at,
    end: at + URL_HINT.length,
  };
};

/** The text with `format` applied to the selection (or taken away), and what to select then */
export function formatMarkdown(edit: MarkdownEdit, format: MarkdownFormat): MarkdownEdit {
  if (format === 'link') return link(edit);
  if (format === 'rule') return rule(edit);
  const lineSign = LINE_SIGNS[format];
  if (lineSign) return prefixLines(edit, lineSign);
  // Code over several lines is a block
  if (format === 'code' && edit.text.slice(edit.start, edit.end).includes('\n')) {
    return wrap(edit, '\n```\n');
  }
  return wrap(edit, SIGNS[format] ?? '');
}
