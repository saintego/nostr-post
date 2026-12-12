/**
 * <str-markdown-toolbar>: buttons that format Markdown, for the chat box and the long text field
 * alike. `formats` chooses which (default all), `messages` renames them. Fires `markdown-format`
 * (detail: the format); the editor applies it (`formatMarkdown`). Parts: `toolbar`, `button`.
 */

import { icon, StrElement, strStyles } from '@stufftr/ui/web';
import { html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { MARKDOWN_FORMATS, type MarkdownFormat } from '../format';
import {
  DEFAULT_MARKDOWN_TOOLBAR_MESSAGES,
  formatTitle,
  MARKDOWN_FORMAT_INFO,
  type MarkdownToolbarMessages,
} from '../toolbar';
import { markdownToolbarStyles } from './toolbarStyles';

const LEVELS: Partial<Record<MarkdownFormat, string>> = { h1: '1', h2: '2', h3: '3' };

@customElement('str-markdown-toolbar')
export class StrMarkdownToolbar extends StrElement {
  static override styles = [...strStyles, markdownToolbarStyles];

  @property({ attribute: false }) formats: readonly MarkdownFormat[] = MARKDOWN_FORMATS;
  @property({ attribute: false }) messages?: Partial<MarkdownToolbarMessages>;

  _fire(format: MarkdownFormat): void {
    this.dispatchEvent(
      new CustomEvent('markdown-format', { detail: format, bubbles: true, composed: true })
    );
  }

  override render() {
    const m = { ...DEFAULT_MARKDOWN_TOOLBAR_MESSAGES, ...this.messages };
    const names = { ...DEFAULT_MARKDOWN_TOOLBAR_MESSAGES.formats, ...this.messages?.formats };
    // Levels tell headings apart; one alone needs none
    const levels = this.formats.filter((f) => LEVELS[f]).length > 1;
    return html`<div class="toolbar" part="toolbar" role="toolbar" aria-label=${m.toolbar}>
      ${this.formats.map((format, i) => {
        const { group, icon: name } = MARKDOWN_FORMAT_INFO[format];
        const before = this.formats[i - 1];
        const newGroup = before !== undefined && MARKDOWN_FORMAT_INFO[before].group !== group;
        const title = formatTitle(format, names);
        return html`${newGroup ? html`<span class="sep" aria-hidden="true"></span>` : ''}
          <button
            type="button"
            class="str-icon-button ${format}"
            part="button"
            title=${title}
            aria-label=${title}
            @mousedown=${(e: Event) => e.preventDefault()}
            @click=${() => this._fire(format)}
          >
            ${icon(name)}${levels && LEVELS[format] ? html`<span class="level">${LEVELS[format]}</span>` : ''}
          </button>`;
      })}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-markdown-toolbar': StrMarkdownToolbar;
  }
}
