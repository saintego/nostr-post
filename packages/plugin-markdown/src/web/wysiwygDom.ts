/**
 * The DOM side of <str-markdown-wysiwyg>: its HTML from Markdown, mention chips, the selection in a
 * shadow root, and the blocks Markdown signs start while typing (`# `, `- `, `1. `, `> `).
 */

import type { MarkdownFormat } from '../format';
import { renderMarkdown } from '../render';
import type { MentionName } from './liveDom';

const MENTION = /nostr:(?:npub1|nprofile1)[a-z0-9]{20,}/g;

/** Not touched by mentions: code and links keep their text */
const KEEP = new Set(['CODE', 'PRE', 'A']);

/** The editor's HTML of a text: the view's safe HTML, without the new lines between its tags */
export const editorHtml = (text: string): string =>
  renderMarkdown(text)
    .replace(/>\n+</g, '><')
    .replace(/<br>\n/g, '<br>')
    .trim();

const chip = (uri: string, names?: MentionName): HTMLElement => {
  const span = document.createElement('span');
  span.className = 'mention';
  span.contentEditable = 'false';
  span.dataset.uri = uri;
  span.textContent = shownName(uri, names);
  return span;
};

/** As the app names it (`@Alice`), or the start of its key */
const shownName = (uri: string, names?: MentionName): string =>
  names?.(uri) ?? `@${uri.slice(6, 18)}…`;

/** The text nodes with a mention not shown as a chip yet (not in code or links) */
function mentionTexts(box: HTMLElement): Text[] {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const kept = !parent || parent.closest('.mention') || KEEP.has(parent.tagName);
    if (!kept && (node.textContent ?? '').match(MENTION)) texts.push(node as Text);
  }
  return texts;
}

/** Mentions in the box's text as chips (kept as their URI), and the chips' names up to date */
export function showMentions(box: HTMLElement, names?: MentionName): void {
  for (const span of box.querySelectorAll<HTMLElement>('span.mention[data-uri]')) {
    const name = shownName(span.dataset.uri ?? '', names);
    if (span.textContent !== name) span.textContent = name;
  }
  for (const text of mentionTexts(box)) {
    const value = text.textContent ?? '';
    const parts = document.createDocumentFragment();
    let at = 0;
    for (const match of value.matchAll(MENTION)) {
      parts.append(value.slice(at, match.index), chip(match[0], names));
      at = match.index + match[0].length;
    }
    parts.append(value.slice(at));
    text.replaceWith(parts);
  }
}

/** The selection inside the box, as a Range (also in a shadow root), or undefined */
export function rangeIn(box: HTMLElement): Range | undefined {
  const root = box.getRootNode();
  const selection = document.getSelection();
  let found: AbstractRange | undefined;
  if (root instanceof ShadowRoot && selection && 'getComposedRanges' in selection) {
    const composed = selection.getComposedRanges as (...args: unknown[]) => StaticRange[];
    try {
      found = composed.call(selection, { shadowRoots: [root] })[0];
    } catch {
      found = composed.call(selection, root)[0];
    }
  } else if (root instanceof ShadowRoot && 'getSelection' in root) {
    const own = (root as ShadowRoot & { getSelection: () => Selection | null }).getSelection();
    found = own && own.rangeCount > 0 ? own.getRangeAt(0) : undefined;
  } else if (selection && selection.rangeCount > 0) {
    found = selection.getRangeAt(0);
  }
  if (!found || !box.contains(found.startContainer) || !box.contains(found.endContainer)) {
    return undefined;
  }
  const range = document.createRange();
  range.setStart(found.startContainer, found.startOffset);
  range.setEnd(found.endContainer, found.endOffset);
  return range;
}

/** Selects a range (the editor's commands act on the selection); WebKit takes this in a shadow root */
export function selectRange(range: Range): void {
  document
    .getSelection()
    ?.setBaseAndExtent(
      range.startContainer,
      range.startOffset,
      range.endContainer,
      range.endOffset
    );
}

/** The element of `tags` around a node, inside the box */
export function around(box: HTMLElement, node: Node, tags: readonly string[]): HTMLElement | null {
  for (let at: Node | null = node; at && at !== box; at = at.parentNode) {
    if (at instanceof HTMLElement && tags.includes(at.tagName)) return at;
  }
  return null;
}

/** Whether nothing of the element's text follows the range */
export function atEnd(element: HTMLElement, range: Range): boolean {
  const after = document.createRange();
  after.setStart(range.endContainer, range.endOffset);
  after.setEnd(element, element.childNodes.length);
  return after.toString() === '';
}

/** Elements a line can't continue after */
const LINE_ENDS = ['TABLE', 'UL', 'OL', 'HR'];

const BLOCK_TAGS = ['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'PRE'];

/** The text of the caret's line before the caret: from its block's start, a block or a <br> */
export function lineBefore(box: HTMLElement, range: Range): string {
  const block = around(box, range.startContainer, BLOCK_TAGS) ?? box;
  const before = document.createRange();
  before.setStart(block, 0);
  before.setEnd(range.startContainer, range.startOffset);
  const nodes = Array.from(before.cloneContents().childNodes);
  let line = '';
  for (const node of nodes.reverse()) {
    if (
      node instanceof HTMLElement &&
      (node.tagName === 'BR' ||
        BLOCK_TAGS.includes(node.tagName) ||
        LINE_ENDS.includes(node.tagName))
    )
      break;
    line = (node.textContent ?? '') + line;
  }
  return line;
}

/** A block a line's Markdown sign starts, typed with its space: `## ` is a heading */
export function blockSign(line: string): MarkdownFormat | undefined {
  const signs: Record<string, MarkdownFormat> = {
    '#': 'h1',
    '##': 'h2',
    '###': 'h3',
    '-': 'list',
    '*': 'list',
    '+': 'list',
    '1.': 'numbered',
    '>': 'quote',
  };
  const sign = /^(\S+)[  ]$/.exec(line)?.[1];
  return sign ? signs[sign] : undefined;
}

/** Nothing shown: no text, no picture or rule (the browser leaves a <br> behind) */
export const isEmpty = (box: HTMLElement): boolean =>
  !box.textContent?.trim() && !box.querySelector('img, hr, .mention');
