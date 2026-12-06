/**
 * <np-chat-input>: writes a message: text with mentions of the chat's people, files, values of
 * field plugins, and the reply or edit it's for. Fires `chat-send` (`{ draft, text }`),
 * `chat-file` (a File), `chat-text` (the draft text as it changes) and `chat-cancel` (reply or
 * edit given up). Parts: `input`, `button`, `hint`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import '@nostr-post/ui/web/dialog';
import '@nostr-post/ui/web/menu-button';
import { encodeNpub } from '@nostr-post/core/nip19';
import '@nostr-post/plugin-markdown/web/live';
import type { NpMarkdownLive } from '@nostr-post/plugin-markdown/web/live';
import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { fieldForm, fieldMessage, fieldPlugins } from '../fieldMessages';
import { nameOf } from '../people';
import type { MessageDraft } from '../types';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';
import { inputStyles } from './chatStyles';
import { formatBar } from './formatBar';
import { loadPlugin } from './plugins';

/** The name being typed after an `@` at the cursor */
const typedName = (text: string): string | undefined => /(?:^|\s)@([^\s@]*)$/.exec(text)?.[1];

const hasKeyboard = (): boolean => matchMedia('(hover: hover)').matches;

@customElement('np-chat-input')
export class NpChatInput extends NpElement {
  static override styles = [...npStyles, inputStyles];

  @property() text = '';
  /** Why the text box has something above it: the message replied to or edited */
  @property() context = '';
  @property({ attribute: false }) people: readonly string[] = [];
  @property({ attribute: false }) plugins: readonly string[] = [];
  /** The transport and how well it protects, shown under the text box */
  @property() security = '';
  @property({ attribute: 'security-hint' }) securityHint = '';
  @property({ type: Boolean }) uploading = false;
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  /** The plugin whose form is open, and what was entered */
  @state() _plugin?: string;
  @state() _value?: unknown;
  @state() _about = '';
  /** The format bar is open */
  @state() _formatting = false;
  /** The text box: formatted as it's typed with the `markdown` plugin, else plain */
  @query('.text') _box?: HTMLTextAreaElement | NpMarkdownLive;
  @query('input[type=file]') _files?: HTMLInputElement;

  override updated(changed: PropertyValues<this>): void {
    if (changed.has('context') && this.context) this._box?.focus();
  }

  _fire(name: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  _setText(text: string): void {
    this.text = text;
    this._fire('chat-text', text);
  }

  _send(): void {
    const text = this.text.trim();
    if (text) this._fire('chat-send', { text });
  }

  _onKey(e: KeyboardEvent): void {
    // On a phone Enter makes a new line
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !hasKeyboard()) return;
    e.preventDefault();
    this._send();
  }

  _onPaste(e: ClipboardEvent): void {
    const file = this.plugins.includes('media') ? e.clipboardData?.files[0] : undefined;
    if (!file) return;
    e.preventDefault();
    this._fire('chat-file', file);
  }

  _onFiles(input: HTMLInputElement): void {
    for (const file of input.files ?? []) this._fire('chat-file', file);
    input.value = '';
  }

  async _openField(plugin: string): Promise<void> {
    // First its plugin: it knows the value's type
    await loadPlugin(plugin);
    this._value = undefined;
    this._about = '';
    this._plugin = plugin;
  }

  _sendField(plugin: string, label: string): void {
    const draft: MessageDraft = fieldMessage(plugin, this._value, this._about.trim() || label);
    this._plugin = undefined;
    this._fire('chat-send', { draft });
  }

  _mention(pubkey: string, typed: string): void {
    const start = this.text.slice(0, this.text.length - typed.length - 1);
    this._setText(`${start}nostr:${encodeNpub(pubkey) ?? pubkey} `);
    this._box?.focus();
  }

  _matches() {
    const typed = typedName(this.text);
    if (typed === undefined) return nothing;
    const found = this.people
      .filter((p) => nameOf(p).toLowerCase().includes(typed.toLowerCase()))
      .slice(0, 6);
    return found.length === 0
      ? nothing
      : html`<div class="matches">
          ${found.map(
            (p) =>
              html`<button
                type="button"
                class="np-chip"
                part="chip"
                @click=${() => this._mention(p, typed)}
              >
                @${nameOf(p)}
              </button>`
          )}
        </div>`;
  }

  _attach() {
    const { messages: m, plugins } = this;
    const fields = fieldPlugins(plugins);
    const media = plugins.includes('media');
    const markdown = plugins.includes('markdown');
    if (!media && !markdown && fields.length === 0) return nothing;
    return html`<np-menu-button icon="＋" label=${m.attach}>
        ${
          markdown
            ? html`<button
                type="button"
                class="np-menu-item"
                role="menuitem"
                @click=${() => {
                  this._formatting = !this._formatting;
                  this._box?.focus();
                }}
              >
                ${this._formatting ? m.hideFormatting : m.formatting}
              </button>`
            : nothing
        }
        ${
          media
            ? html`<button
                type="button"
                class="np-menu-item"
                role="menuitem"
                @click=${() => this._files?.click()}
              >
                ${m.file}
              </button>`
            : nothing
        }
        ${fields.map(
          (id) =>
            html`<button
              type="button"
              class="np-menu-item"
              role="menuitem"
              @click=${() => void this._openField(id)}
            >
              ${m.plugins[id] ?? id}
            </button>`
        )}
      </np-menu-button>
      <input
        type="file"
        multiple
        aria-label=${m.file}
        @change=${(e: Event) => this._onFiles(e.target as HTMLInputElement)}
      />`;
  }

  _textBox() {
    const m = this.messages;
    const onInput = (e: Event) => this._setText((e.target as HTMLTextAreaElement).value);
    const onKey = (e: KeyboardEvent) => this._onKey(e);
    const onPaste = (e: ClipboardEvent) => this._onPaste(e);
    return this.plugins.includes('markdown')
      ? html`<np-markdown-live
          class="text"
          exportparts="input"
          .placeholder=${m.placeholder}
          .value=${live(this.text)}
          @input=${onInput}
          @keydown=${onKey}
          @paste=${onPaste}
        ></np-markdown-live>`
      : html`<textarea
          class="text np-input"
          part="input"
          rows="1"
          aria-label=${m.placeholder}
          placeholder=${m.placeholder}
          .value=${live(this.text)}
          @input=${onInput}
          @keydown=${onKey}
          @paste=${onPaste}
        ></textarea>`;
  }

  _field() {
    const { _plugin: plugin, messages: m } = this;
    if (!plugin) return nothing;
    const label = m.plugins[plugin] ?? plugin;
    const onChange = (e: CustomEvent<{ value: Record<string, unknown> }>) => {
      this._value = e.detail.value.value;
    };
    return html`<np-dialog
      open
      heading=${label}
      @close=${() => {
        this._plugin = undefined;
      }}
    >
      <nostr-post-fields
        .manifest=${fieldForm(plugin, label)}
        @change=${onChange}
      ></nostr-post-fields>
      <label class="np-field">
        <span class="np-label">${m.fieldAbout}</span>
        <input
          class="np-input"
          part="input"
          .value=${live(this._about)}
          @input=${(e: Event) => {
            this._about = (e.target as HTMLInputElement).value;
          }}
        />
      </label>
      <div class="np-dialog-actions">
        <button
          type="button"
          class="np-button np-filled"
          ?disabled=${this._value === undefined || this._value === ''}
          @click=${() => this._sendField(plugin, label)}
        >
          ${m.send}
        </button>
      </div>
    </np-dialog>`;
  }

  override render() {
    const m = this.messages;
    return html`${
      this.context
        ? html`<div class="context">
            <span>${this.context}</span>
            <button
              type="button"
              class="np-button np-text np-small"
              part="button"
              @click=${() => this._fire('chat-cancel')}
            >
              ${m.cancel}
            </button>
          </div>`
        : nothing
    }
      ${this._matches()}
      ${
        this._formatting
          ? formatBar(
              m,
              (f) => (this._box as NpMarkdownLive | undefined)?.format(f),
              () => {
                this._formatting = false;
              }
            )
          : nothing
      }
      <div class="line">
        ${this._attach()}
        ${this._textBox()}
        <button
          type="button"
          class="np-button np-filled"
          part="button primary"
          ?disabled=${!this.text.trim()}
          @click=${() => this._send()}
        >
          ${m.send}
        </button>
      </div>
      <div class="security" part="hint" title=${this.securityHint}>
        ${this.uploading ? m.uploading : this.security}
      </div>
      ${this._field()}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-input': NpChatInput;
  }
}
