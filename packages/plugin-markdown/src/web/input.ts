/**
 * @nostr-post/plugin-markdown - <np-markdown-input>: the long text field.
 *
 * The formatting toolbar (`<np-markdown-toolbar>`) over the live editor (`<np-markdown-live>`):
 * the text is Markdown, formatted as it's typed, the same editor as the chat box. Preview shows it
 * as readers will (images, tables). Accepts `.value` (string), `.field` (PostField) and
 * `.messages`; fires `np-value-changed` with `{ detail: { value } }`.
 */

import type { PostField } from '@nostr-post/plugins/types';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import type { MarkdownPluginConfig } from '../core';
import type { MarkdownFormat } from '../format';
import { DEFAULT_MARKDOWN_INPUT_MESSAGES, type MarkdownInputMessages } from './inputMessages';
import { markdownInputStyles } from './inputStyles';
import type { NpMarkdownLive } from './live';
import './live';
import './toolbar';
import './view';

@customElement('np-markdown-input')
export class NpMarkdownInput extends NpElement {
  static override styles = [...npStyles, markdownInputStyles];

  /** Composers pass `undefined` for an empty field */
  @property({ type: String }) value: string | undefined = '';
  @property({ type: Object }) field: PostField | null = null;
  @property({ attribute: false }) messages?: Partial<MarkdownInputMessages>;

  @state() _preview = false;
  @query('np-markdown-live') _editor?: NpMarkdownLive;

  get _config(): MarkdownPluginConfig {
    return (this.field?.metadata as MarkdownPluginConfig) || {};
  }

  _onInput(e: Event): void {
    const value = (e.currentTarget as NpMarkdownLive).value;
    this.value = value;
    this.dispatchEvent(
      new CustomEvent('np-value-changed', { detail: { value }, bubbles: true, composed: true })
    );
  }

  async _format(format: MarkdownFormat): Promise<void> {
    this._preview = false;
    await this.updateComplete;
    this._editor?.format(format);
  }

  override render() {
    const m = { ...DEFAULT_MARKDOWN_INPUT_MESSAGES, ...this.messages };
    const text = this.value ?? '';
    const minHeight = `${this._config.minHeight ?? 200}px`;
    return html`<div class="container" part="card">
      <div class="toolbar">
        <np-markdown-toolbar
          .messages=${m.toolbar}
          @markdown-format=${(e: CustomEvent<MarkdownFormat>) => void this._format(e.detail)}
        ></np-markdown-toolbar>
        <span class="toolbar-spacer"></span>
        <div class="np-segmented" role="group">
          <button
            type="button"
            class="np-segment"
            part="button"
            aria-pressed=${!this._preview}
            @click=${() => {
              this._preview = false;
            }}
          >
            ${m.write}
          </button>
          <button
            type="button"
            class="np-segment"
            part="button"
            aria-pressed=${this._preview}
            @click=${() => {
              this._preview = true;
            }}
          >
            ${m.preview}
          </button>
        </div>
      </div>
      ${
        this._preview
          ? html`<np-markdown-view class="preview" style="min-height:${minHeight}" .value=${text}></np-markdown-view>`
          : html`<np-markdown-live
              class="editor"
              style="--np-markdown-live-min-height:${minHeight}"
              label=${this.field?.metadata?.label ?? ''}
              .value=${text}
              placeholder=${this._config.placeholder ?? m.placeholder}
              @input=${(e: Event) => this._onInput(e)}
            ></np-markdown-live>`
      }
      <div class="footer">${m.length(text.length)}</div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-markdown-input': NpMarkdownInput;
  }
}
