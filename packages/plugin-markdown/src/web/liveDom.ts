/**
 * The DOM side of <str-markdown-live>: the formatted runs as HTML, the text back from what the
 * browser made of it, and the caret as an offset into the text.
 */

import { type MarkdownRun, markdownRuns } from '../marks';

/** Escaped as the browser writes text back (`innerHTML`), so equal HTML means nothing changed */
const escapeText = (text: string): string =>
  text.replace(
    /[&<>\u00a0]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\u00a0': '&nbsp;' })[c] ?? c
  );

/** The end mark: a last empty line shows only with a `<br>` after it */
const END = '<br data-end="">';

/** A mention's name, from the app: undefined leaves the mention as text */
export type MentionName = (uri: string) => string | undefined;

const escapeAttribute = (text: string): string => escapeText(text).replace(/"/g, '&quot;');

const spanOf = ({ text, marks }: MarkdownRun, names?: MentionName): string => {
  const shown = marks.filter((m) => m !== 'item');
  const name = marks.includes('mention') ? names?.(text) : undefined;
  // Shown as its name, kept as its text; not editable inside, so it's deleted as one
  const mention = name ? ` contenteditable="false" data-name="${escapeAttribute(name)}"` : '';
  return shown.length
    ? `<span class="${shown.map((m) => `m-${m}`).join(' ')}"${mention}>${escapeText(text)}</span>`
    : escapeText(text);
};

/**
 * The HTML of a text, each run in a span with its marks as classes. A list item's line, its line
 * break included, is in one more span the styles make a block, for a hanging indent. With `names`,
 * a mention shows its name.
 */
export function runsHtml(text: string, names?: MentionName): string {
  let html = '';
  let inItem = false;
  for (const r of markdownRuns(text)) {
    if (!inItem && r.marks.includes('item')) {
      html += '<span class="m-item">';
      inItem = true;
    }
    html += spanOf(r, names);
    if (inItem && r.text === '\n') {
      html += '</span>';
      inItem = false;
    }
  }
  if (inItem) html += '</span>';
  return text.endsWith('\n') ? html + END : html;
}

interface Piece {
  node: Node;
  /** Where it starts in the text */
  start: number;
  length: number;
}

const isBlock = (node: Node): boolean =>
  node instanceof HTMLElement && (node.tagName === 'DIV' || node.tagName === 'P');

const isEndMark = (node: Node): boolean =>
  node instanceof HTMLBRElement && node.dataset.end !== undefined;

/** What a node adds of its own: its text, a line break, or a new line where a block starts */
const ownLength = (node: Node, at: number): number => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent?.length ?? 0;
  // A last `<br>` is the browser's placeholder of an empty line (left after deleting it all):
  // our own line breaks are text
  if (node instanceof HTMLBRElement) return isEndMark(node) || !node.nextSibling ? 0 : 1;
  return isBlock(node) && at > 0 && node.previousSibling ? 1 : 0;
};

/** The pieces of text the box holds, in order: text nodes, and line breaks the browser added */
function pieces(root: Node): Piece[] {
  const all: Piece[] = [];
  let at = 0;
  const walk = (node: Node): void => {
    for (const child of node.childNodes) {
      const length = ownLength(child, at);
      if (length > 0) all.push({ node: child, start: at, length });
      at += length;
      if (child.nodeType === Node.ELEMENT_NODE) walk(child);
    }
  };
  walk(root);
  return all;
}

/** The text the box holds */
export function boxText(root: Node): string {
  return pieces(root)
    .map(({ node }) => (node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '') : '\n'))
    .join('');
}

/** Where a DOM position is in the text: the length of the text before it */
export function offsetOf(root: Node, node: Node, offset: number): number {
  const before = document.createRange();
  before.setStart(root, 0);
  before.setEnd(node, offset);
  return boxText(before.cloneContents()).length;
}

/** The DOM position of an offset in the text */
export function pointAt(root: Node, offset: number): [Node, number] {
  for (const piece of pieces(root)) {
    const end = piece.start + piece.length;
    // Right after a list item's line break is the next line's start: the break's end in the
    // item's block would still be on the item's line
    const breaksAtEnd =
      offset === end &&
      piece.node.parentElement?.classList.contains('m-item') &&
      piece.node.textContent?.endsWith('\n');
    if (piece.node.nodeType === Node.TEXT_NODE && offset <= end && !breaksAtEnd) {
      return [piece.node, offset - piece.start];
    }
    if (piece.node.nodeType !== Node.TEXT_NODE && offset === piece.start) {
      const parent = piece.node.parentNode ?? root;
      return [parent, Array.prototype.indexOf.call(parent.childNodes, piece.node)];
    }
  }
  const last =
    root.lastChild instanceof HTMLBRElement ? root.childNodes.length - 1 : root.childNodes.length;
  return [root, Math.max(0, last)];
}

/** The selection inside a shadow root, as offsets into its box's text */
export function selectionIn(box: HTMLElement): { start: number; end: number } | undefined {
  const root = box.getRootNode();
  const selection = document.getSelection();
  let range: AbstractRange | undefined;
  if (root instanceof ShadowRoot && selection && 'getComposedRanges' in selection) {
    const composed = selection.getComposedRanges as (...args: unknown[]) => StaticRange[];
    try {
      range = composed.call(selection, { shadowRoots: [root] })[0];
    } catch {
      range = composed.call(selection, root)[0];
    }
  } else if (root instanceof ShadowRoot && 'getSelection' in root) {
    const own = (root as ShadowRoot & { getSelection: () => Selection | null }).getSelection();
    range = own && own.rangeCount > 0 ? own.getRangeAt(0) : undefined;
  } else if (selection && selection.rangeCount > 0) {
    range = selection.getRangeAt(0);
  }
  if (!range || !box.contains(range.startContainer) || !box.contains(range.endContainer)) {
    return undefined;
  }
  return {
    start: offsetOf(box, range.startContainer, range.startOffset),
    end: offsetOf(box, range.endContainer, range.endOffset),
  };
}

export function select(box: HTMLElement, start: number, end: number): void {
  const [startNode, startOffset] = pointAt(box, start);
  const [endNode, endOffset] = pointAt(box, end);
  document.getSelection()?.setBaseAndExtent(startNode, startOffset, endNode, endOffset);
}
