/** The format bar of the chat input (from its + menu): formats the selection, for who doesn't know Markdown */

import { MARKDOWN_FORMATS, type MarkdownFormat } from '@nostr-post/plugin-markdown';
import { html } from 'lit';
import type { ChatMessages } from './chatMessages';

/** What each button shows; its name comes from the messages */
const FACES: Record<MarkdownFormat, string> = {
  bold: 'B',
  italic: 'I',
  strike: 'S',
  code: '</>',
  heading: 'H',
  quote: '❝',
  list: '•',
  link: '🔗',
};

export const formatBar = (
  m: ChatMessages,
  onFormat: (format: MarkdownFormat) => void,
  onClose: () => void
) =>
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
    <button
      type="button"
      class="np-icon-button close"
      part="button"
      title=${m.hideFormatting}
      aria-label=${m.hideFormatting}
      @click=${onClose}
    >
      ✕
    </button>
  </div>`;
