/**
 * Formatting in a Markdown text box: wraps the selection in the signs of a format, or takes them
 * away when they are already there. Pure: the caller puts the text and the selection back.
 */

export type MarkdownFormat =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'heading'
  | 'quote'
  | 'list'
  | 'link';

export const MARKDOWN_FORMATS: readonly MarkdownFormat[] = [
  'bold',
  'italic',
  'strike',
  'code',
  'heading',
  'quote',
  'list',
  'link',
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
/** Signs at a line's start: the one a format adds, and what counts as it when taking it away */
const LINE_SIGNS: Partial<Record<MarkdownFormat, { add: string; has: RegExp }>> = {
  heading: { add: '## ', has: /^#{1,6} / },
  quote: { add: '> ', has: /^> ?/ },
  list: { add: '- ', has: /^[-*+] / },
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
const prefixLines = (
  { text, start, end }: MarkdownEdit,
  { add, has }: { add: string; has: RegExp }
): MarkdownEdit => {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const next = text.indexOf('\n', end);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  const remove = lines.every((line) => has.test(line));
  const changed = lines.map((line) => (remove ? line.replace(has, '') : add + line));
  const joined = changed.join('\n');
  // The caret moves with its line's start
  const shift = (changed[0]?.length ?? 0) - (lines[0]?.length ?? 0);
  return {
    text: text.slice(0, from) + joined + text.slice(to),
    start: Math.max(from, start + shift),
    end: from + joined.length - (to - end),
  };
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
  const lineSign = LINE_SIGNS[format];
  if (lineSign) return prefixLines(edit, lineSign);
  // Code over several lines is a block
  if (format === 'code' && edit.text.slice(edit.start, edit.end).includes('\n')) {
    return wrap(edit, '\n```\n');
  }
  return wrap(edit, SIGNS[format] ?? '');
}
