/**
 * Markdown from the visual editor's HTML (`<str-markdown-wysiwyg>`): headings, bold, italic,
 * strikethrough, code, links, images, quotes, lists (nested), rules, tables and mentions (an
 * element with `data-uri`, e.g. a `nostr:npub1…` chip). Takes nodes, not a string, and needs no
 * DOM of its own: any tree with the DOM's node fields works.
 */

/** The fields of a DOM node it reads */
export interface MarkdownSourceNode {
  readonly nodeType: number;
  readonly textContent: string | null;
  readonly childNodes: ArrayLike<MarkdownSourceNode>;
  readonly parentNode: MarkdownSourceNode | null;
  readonly nodeName: string;
  getAttribute?(name: string): string | null;
  readonly style?: {
    readonly fontWeight?: string;
    readonly fontStyle?: string;
    readonly textDecoration?: string;
  };
}

const TEXT = 3;
const ELEMENT = 1;

const name = (node: MarkdownSourceNode): string => node.nodeName.toLowerCase();
const attr = (node: MarkdownSourceNode, key: string): string => node.getAttribute?.(key) ?? '';
const children = (node: MarkdownSourceNode): MarkdownSourceNode[] => Array.from(node.childNodes);

const inside = (node: MarkdownSourceNode, tag: string): boolean => {
  for (let at = node.parentNode; at; at = at.parentNode) if (name(at) === tag) return true;
  return false;
};

/** Wraps text in a sign, the spaces at its ends kept outside (`** x**` isn't bold) */
const wrap = (text: string, sign: string): string => {
  const [, before = '', inner = '', after = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text) ?? [];
  return inner ? `${before}${sign}${inner}${sign}${after}` : text;
};

const BLOCKS = new Set([
  'p',
  'div',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'hr',
  'table',
]);

/** Indents every line after the first: a list item's own lines and nested lists */
const indent = (text: string, by: string): string => text.replace(/\n(?=.)/g, `\n${by}`);

function listItem(node: MarkdownSourceNode, inner: string): string {
  const list = node.parentNode;
  const sign =
    list && name(list) === 'ol'
      ? `${
          children(list)
            .filter((c) => name(c) === 'li')
            .indexOf(node) + 1
        }. `
      : '- ';
  return `${sign}${indent(inner.trim(), ' '.repeat(sign.length))}\n`;
}

function table(node: MarkdownSourceNode): string {
  const rows: MarkdownSourceNode[] = [];
  const collect = (at: MarkdownSourceNode) => {
    for (const child of children(at)) {
      if (name(child) === 'tr') rows.push(child);
      else if (child.nodeType === ELEMENT) collect(child);
    }
  };
  collect(node);
  const cells = rows.map((row) =>
    children(row)
      .filter((c) => name(c) === 'td' || name(c) === 'th')
      .map((c) => inline(c).replaceAll('|', '\\|').replace(/\n/g, ' ').trim())
  );
  const width = Math.max(0, ...cells.map((r) => r.length));
  if (width === 0) return '';
  const line = (r: string[]) =>
    `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`;
  const [head = [], ...body] = cells;
  return `${[line(head), line(Array(width).fill('---')), ...body.map(line)].join('\n')}\n\n`;
}

/** The children's Markdown; a block after text starts on its own line (`one<div>two</div>`) */
function inline(node: MarkdownSourceNode): string {
  let text = '';
  for (const child of children(node)) {
    const block = child.nodeType === ELEMENT && BLOCKS.has(name(child));
    if (block && text && !text.endsWith('\n')) text += '\n';
    text += walk(child);
  }
  return text;
}

function styled(node: MarkdownSourceNode, inner: string): string {
  const style = node.style;
  if (!style) return inner;
  let text = inner;
  if (style.fontWeight === 'bold' || Number(style.fontWeight) >= 600) text = wrap(text, '**');
  if (style.fontStyle === 'italic') text = wrap(text, '*');
  if (style.textDecoration?.includes('line-through')) text = wrap(text, '~~');
  return text;
}

const heading = (level: number) => (_node: MarkdownSourceNode, inner: string) =>
  inner.trim() ? `${'#'.repeat(level)} ${inner.trim()}\n\n` : '';
const signed = (sign: string) => (_node: MarkdownSourceNode, inner: string) => wrap(inner, sign);

/** Each element's Markdown, from its children's */
const ELEMENTS: Readonly<Record<string, (node: MarkdownSourceNode, inner: string) => string>> = {
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
  h5: heading(5),
  h6: heading(6),
  strong: signed('**'),
  b: signed('**'),
  em: signed('*'),
  i: signed('*'),
  s: signed('~~'),
  strike: signed('~~'),
  del: signed('~~'),
  code: (node, inner) => (inside(node, 'pre') || !inner ? inner : `\`${inner}\``),
  pre: (_node, inner) => `\`\`\`\n${inner.replace(/\n$/, '')}\n\`\`\`\n\n`,
  a: (node, inner) => {
    const href = attr(node, 'href');
    return href && inner !== href ? `[${inner}](${href})` : inner || href;
  },
  img: (node) => `![${attr(node, 'alt')}](${attr(node, 'src')})`,
  blockquote: (_node, inner) =>
    `${inner
      .trim()
      .split('\n')
      .map((l) => (l ? `> ${l}` : '>'))
      .join('\n')}\n\n`,
  ul: (node, inner) => (inside(node, 'li') ? inner : `${inner}\n`),
  ol: (node, inner) => (inside(node, 'li') ? inner : `${inner}\n`),
  li: listItem,
  hr: () => '---\n\n',
  br: () => '\n',
  p: (_node, inner) => `${inner}\n\n`,
  // The browser's line in the editor; an empty one (a lone <br>) is an empty line
  div: (node, inner) => (children(node).every((c) => name(c) === 'br') ? '\n' : `${inner}\n`),
  span: styled,
  font: styled,
};

function walk(node: MarkdownSourceNode): string {
  if (node.nodeType === TEXT) {
    const text = (node.textContent ?? '').replaceAll('\u00a0', ' ');
    return inside(node, 'pre') ? text : text.replace(/\n/g, ' ');
  }
  if (node.nodeType !== ELEMENT) return '';
  const uri = attr(node, 'data-uri');
  if (uri) return uri;
  const tag = name(node);
  if (tag === 'table') return table(node);
  const inner = inline(node);
  const element = ELEMENTS[tag];
  if (element) return element(node, inner);
  return BLOCKS.has(tag) ? `${inner}\n` : inner;
}

/** The Markdown of an editor's content (its root node's children) */
export function markdownFromHtml(root: MarkdownSourceNode): string {
  return inline(root)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
