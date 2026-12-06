/**
 * <np-chat-input>: writes a message from the chat's form (`ChatForm`): text with mentions of the
 * chat's people, photos and files kept until Send, values of field plugins, and the reply or edit
 * it's for. Fires `chat-send` (`{ draft }`, or `{ text, files }`), `chat-text` (the draft text as
 * it changes) and `chat-cancel` (reply or edit given up). Parts: `input`, `button`, `hint`, `chip`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import '@nostr-post/ui/web/dialog';
import '@nostr-post/ui/web/menu-button';
import { encodeNpub } from '@nostr-post/core/nip19';
import '@nostr-post/plugin-markdown/web/live';
import type { NpMarkdownLive } from '@nostr-post/plugin-markdown/web/live';
import type { MediaPluginConfig } from '@nostr-post/plugin-media';
import {
  compressImage,
  deferFile,
  deferredFile,
  preferredQuality,
  releaseDeferred,
} from '@nostr-post/plugin-media/browser';
import { icon } from '@nostr-post/ui/web';
import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import {
  type ChatField,
  type ChatForm,
  chatFormOf,
  DEFAULT_CHAT_PLUGINS,
  formParts,
  writesMarkdown,
} from '../chatForm';
import { fieldMessage } from '../fieldMessages';
import { nameOf } from '../people';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';
import { inputStyles } from './chatStyles';
import { formatBar } from './formatBar';
import { attachMenu, fieldDialog, filesDialog, stagedFiles } from './inputParts';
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
  /** What can be written: the text box, files, values to attach */
  @property({ attribute: false }) form: ChatForm = chatFormOf(DEFAULT_CHAT_PLUGINS);
  /** `@` suggests the chat's people */
  @property({ type: Boolean }) mentions = true;
  /** The transport and how well it protects, shown under the text box */
  @property() security = '';
  @property({ attribute: 'security-hint' }) securityHint = '';
  @property({ type: Boolean }) uploading = false;
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  /** The field whose input is open, and what was entered */
  @state() _field?: ChatField;
  @state() _value?: unknown;
  @state() _about = '';
  /** The format bar is open */
  @state() _formatting = false;
  /** Choosing photos and files */
  @state() _picking = false;
  /** Photos and files to send with the message (their local URLs, `deferFile`) */
  @state() _staged: readonly string[] = [];
  /** The text box: formatted as it's typed when the text field writes Markdown, else plain */
  @query('.text') _box?: HTMLTextAreaElement | NpMarkdownLive;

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

  /** The files waiting to be sent are these; the others are forgotten */
  _stage(urls: readonly string[]): void {
    for (const url of this._staged) if (!urls.includes(url)) releaseDeferred(url);
    this._staged = urls;
  }

  _send(): void {
    const text = this.text.trim();
    const files = this._staged.flatMap((url) => deferredFile(url) ?? []);
    if (!text && files.length === 0) return;
    this._fire('chat-send', { text, files });
    this._stage([]);
  }

  _onKey(e: KeyboardEvent): void {
    // On a phone Enter makes a new line
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !hasKeyboard()) return;
    e.preventDefault();
    this._send();
  }

  /** Pasted photos and files wait with the message, shrunk to the user's quality */
  _onPaste(e: ClipboardEvent): void {
    const field = formParts(this.form).files;
    const pasted = [...(e.clipboardData?.files ?? [])];
    if (!field || pasted.length === 0) return;
    e.preventDefault();
    const quality = preferredQuality(field.metadata as MediaPluginConfig | undefined);
    void Promise.all(pasted.map((file) => compressImage(file, quality))).then((files) =>
      this._stage([...this._staged, ...files.map(deferFile)])
    );
  }

  async _openFiles(): Promise<void> {
    await loadPlugin('media');
    this._picking = true;
  }

  async _openField(field: ChatField): Promise<void> {
    // First its plugin: it knows the value's type
    await loadPlugin(field.uiPlugin);
    this._value = undefined;
    this._about = '';
    this._field = field;
  }

  _sendField(field: ChatField, label: string): void {
    const draft = fieldMessage(field.uiPlugin, this._value, this._about.trim() || label);
    this._field = undefined;
    this._fire('chat-send', { draft });
  }

  _mention(pubkey: string, typed: string): void {
    const start = this.text.slice(0, this.text.length - typed.length - 1);
    this._setText(`${start}nostr:${encodeNpub(pubkey) ?? pubkey} `);
    this._box?.focus();
  }

  _matches() {
    const typed = this.mentions ? typedName(this.text) : undefined;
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

  _textBox() {
    const m = this.messages;
    const onInput = (e: Event) => this._setText((e.target as HTMLTextAreaElement).value);
    const onKey = (e: KeyboardEvent) => this._onKey(e);
    const onPaste = (e: ClipboardEvent) => this._onPaste(e);
    return writesMarkdown(this.form)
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
      ${stagedFiles(this)}
      <div class="line">
        ${attachMenu(this)}
        ${this._textBox()}
        <button
          type="button"
          class="send np-icon-button np-filled"
          part="button primary"
          aria-label=${m.send}
          title=${m.send}
          ?disabled=${!this.text.trim() && this._staged.length === 0}
          @click=${() => this._send()}
        >
          ${icon('send')}
        </button>
      </div>
      <div class="security" part="hint" title=${this.securityHint}>
        ${this.uploading ? m.uploading : this.security}
      </div>
      ${fieldDialog(this)} ${filesDialog(this)}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-input': NpChatInput;
  }
}
