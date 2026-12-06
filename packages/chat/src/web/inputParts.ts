/**
 * Parts of <np-chat-input> from its form: the + menu, the dialog of a value to attach, the files
 * dialog (plugin-media's input, keeping the files to send them encrypted) and the files waiting
 * to be sent.
 */

import { deferredFile } from '@nostr-post/plugin-media/browser';
import { icon } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { type ChatField, formParts, writesMarkdown } from '../chatForm';
import { fieldForm } from '../fieldMessages';
import type { NpChatInput } from './inputElement';

/** The field's name in the + menu: its label, the plugin's name, its id */
export const fieldLabel = (input: NpChatInput, field: ChatField): string =>
  field.metadata?.label ?? input.messages.plugins[field.uiPlugin] ?? field.id;

const menuItem = (label: string, onClick: () => void) =>
  html`<button type="button" class="np-menu-item" role="menuitem" @click=${onClick}>
    ${label}
  </button>`;

export function attachMenu(input: NpChatInput) {
  const { messages: m, form } = input;
  const { files, attach } = formParts(form);
  const markdown = writesMarkdown(form);
  if (!files && !markdown && attach.length === 0) return nothing;
  return html`<np-menu-button label=${m.attach}>
    <span slot="icon">${icon('add')}</span>
    ${
      markdown
        ? menuItem(input._formatting ? m.hideFormatting : m.formatting, () => {
            input._formatting = !input._formatting;
            input._box?.focus();
          })
        : nothing
    }
    ${files ? menuItem(fieldLabel(input, files), () => void input._openFiles()) : nothing}
    ${attach.map((field) => menuItem(fieldLabel(input, field), () => void input._openField(field)))}
  </np-menu-button>`;
}

/** The open field's input in a dialog, with what the value is about */
export function fieldDialog(input: NpChatInput) {
  const { _field: field, messages: m } = input;
  if (!field) return nothing;
  const label = fieldLabel(input, field);
  const onChange = (e: CustomEvent<{ value: Record<string, unknown> }>) => {
    input._value = e.detail.value.value;
  };
  // A place picked by name names the value, unless the user wrote something
  const onValue = (e: CustomEvent<{ label?: string }>) => {
    const named = e.detail?.label;
    if (named && !input._about) input._about = named;
  };
  return html`<np-dialog
    open
    heading=${label}
    @close=${() => {
      input._field = undefined;
    }}
  >
    <nostr-post-fields
      .manifest=${fieldForm(field.uiPlugin, label, field)}
      @change=${onChange}
      @np-value-changed=${onValue}
    ></nostr-post-fields>
    <label class="np-field">
      <span class="np-label">${m.fieldAbout}</span>
      <input
        class="np-input"
        part="input"
        .value=${live(input._about)}
        @input=${(e: Event) => {
          input._about = (e.target as HTMLInputElement).value;
        }}
      />
    </label>
    <div class="np-dialog-actions">
      <button
        type="button"
        class="np-button np-filled"
        ?disabled=${input._value === undefined || input._value === ''}
        @click=${() => input._sendField(field, label)}
      >
        ${m.send}
      </button>
    </div>
  </np-dialog>`;
}

/** Choosing photos and files with plugin-media's input: kept here, sent with the message */
export function filesDialog(input: NpChatInput) {
  const files = formParts(input.form).files;
  if (!input._picking || !files) return nothing;
  const label = fieldLabel(input, files);
  const [field] = fieldForm('media', label, files).fields;
  const close = () => {
    input._picking = false;
    input._box?.focus();
  };
  return html`<np-dialog open heading=${label} @close=${close}>
    <np-media-input
      defer
      .field=${field}
      .value=${input._staged}
      @np-value-changed=${(e: CustomEvent<{ value: string[] }>) => input._stage(e.detail.value)}
    ></np-media-input>
    <div class="np-dialog-actions">
      <button type="button" class="np-button np-filled" @click=${close}>
        ${input.messages.filesDone}
      </button>
    </div>
  </np-dialog>`;
}

/** The files waiting to go with the message: a preview each, and remove */
export function stagedFiles(input: NpChatInput) {
  if (input._staged.length === 0) return nothing;
  const m = input.messages;
  return html`<div class="staged">
    ${input._staged.map((url) => {
      const file = deferredFile(url);
      const name = file?.name ?? '';
      const preview = file?.type.startsWith('image/')
        ? html`<img src=${url} alt=${name} />`
        : html`<span class="name">${name}</span>`;
      return html`<span class="staged-file" part="chip">
        ${preview}
        <button
          type="button"
          class="np-icon-button np-small"
          part="button"
          title=${m.removeFile(name)}
          aria-label=${m.removeFile(name)}
          @click=${() => input._stage(input._staged.filter((u) => u !== url))}
        >
          ✕
        </button>
      </span>`;
    })}
  </div>`;
}
