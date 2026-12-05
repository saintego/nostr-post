/** The format bar of the chat input: Markdown signs around the selection, for who doesn't know them */

import { formatMarkdown, MARKDOWN_FORMATS, type MarkdownFormat } from '@nostr-post/plugin-markdown';
import { html } from 'lit';
import type { ChatMessages } from './chatMessages';

/** What each button shows; its name comes from the messages */
const FACES: Record<MarkdownFormat, string> = {
  bold: 'B',
  italic: 'I',
  strike: 'S',
  code: '</>',
  quote: '❝',
  list: '•',
  link: '🔗',
};

/** Formats the text box's selection and selects the result; returns the new text */
export function applyFormat(box: HTMLTextAreaElement, format: MarkdownFormat): string {
  const edit = formatMarkdown(
    { text: box.value, start: box.selectionStart, end: box.selectionEnd },
    format
  );
  box.value = edit.text;
  box.focus();
  box.setSelectionRange(edit.start, edit.end);
  return edit.text;
}

export const formatBar = (m: ChatMessages, onFormat: (format: MarkdownFormat) => void) =>
  html`<div class="format" role="toolbar" aria-label=${m.formatting}>
    ${MARKDOWN_FORMATS.map(
      (format) =>
        html`<button
          type="button"
          class="np-icon-button ${format}"
          part="button"
          title=${m.formats[format]}
          aria-label=${m.formats[format]}
          @mousedown=${(e: Event) => e.preventDefault()}
          @click=${() => onFormat(format)}
        >
          ${FACES[format]}
        </button>`
    )}
  </div>`;
