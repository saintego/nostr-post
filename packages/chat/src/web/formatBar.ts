/**
 * The format bar of the chat input (from its + menu): plugin-markdown's toolbar with the formats a
 * chat message needs, and a close button
 */

import type { MarkdownFormat } from '@nostr-post/plugin-markdown';
import '@nostr-post/plugin-markdown/web/toolbar';
import { icon } from '@nostr-post/ui/web';
import { html } from 'lit';
import type { ChatMessages } from './chatMessages';

/** One heading level is enough in a message */
export const CHAT_FORMATS: readonly MarkdownFormat[] = [
  'bold',
  'italic',
  'strike',
  'code',
  'h2',
  'quote',
  'list',
  'link',
];

export const formatBar = (
  m: ChatMessages,
  onFormat: (format: MarkdownFormat) => void,
  onClose: () => void
) =>
  html`<div class="format">
    <np-markdown-toolbar
      .formats=${CHAT_FORMATS}
      .messages=${{ toolbar: m.formatting, formats: m.formats }}
      @markdown-format=${(e: CustomEvent<MarkdownFormat>) => onFormat(e.detail)}
    ></np-markdown-toolbar>
    <button
      type="button"
      class="np-icon-button close"
      part="button"
      title=${m.hideFormatting}
      aria-label=${m.hideFormatting}
      @click=${onClose}
    >
      ${icon('close')}
    </button>
  </div>`;
