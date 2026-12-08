/**
 * Parts of <np-chat-input> from its form: the + menu (each item with its icon and name; photos and
 * files first), the dialog of a value to attach, photos and files (the long text field's panel:
 * choose or drop them, the photo quality; they're kept to be sent encrypted; in the menu, or as a
 * button of their own with `files-button`) and the files waiting to be sent.
 */

import type { MediaPluginConfig } from '@nostr-post/plugin-media';
import { deferredFile } from '@nostr-post/plugin-media/browser';
import { pluginRegistry } from '@nostr-post/plugins/registry';
import '@nostr-post/web/field-action-panel';
import type { NpIconName } from '@nostr-post/ui';
import { icon, iconOrText } from '@nostr-post/ui/web';
import '@nostr-post/ui/web/choice-list';
import '@nostr-post/ui/web/drop-zone';
import type { PanelFieldAction } from '@nostr-post/web/field-action-panel';
import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { type ChatField, formParts, writesMarkdown } from '../chatForm';
import { fieldForm } from '../fieldMessages';
import type { NpChatInput } from './inputElement';

/** The field's name in the + menu: its label, the plugin's name, its id */
export const fieldLabel = (input: NpChatInput, field: ChatField): string =>
  field.metadata?.label ?? input.messages.plugins[field.uiPlugin] ?? field.id;

/** The + menu's icon of each field plugin; others show their name only */
const PLUGIN_ICONS: Record<string, NpIconName> = {
  media: 'image',
  geo: 'location',
  date: 'date',
  stars: 'star',
  venue: 'place',
  reference: 'link',
  hashtag: 'tag',
  payment: 'payment',
};

const menuItem = (label: string, onClick: () => void, iconName?: NpIconName) =>
  html`<button type="button" class="np-menu-item" role="menuitem" @click=${onClick}>
    ${iconName ? icon(iconName) : nothing}${label}
  </button>`;

/** The media plugin's action for the form's files field, once the plugin has loaded */
function mediaAction(input: NpChatInput) {
  const files = formParts(input.form).files;
  if (!files || !input._mediaReady) return undefined;
  const label = fieldLabel(input, files);
  const [field] = fieldForm('media', label, files).fields;
  const [media] = (field && pluginRegistry.get('media')?.getFieldActions?.(field)) || [];
  if (!media) return undefined;
  const config = files.metadata as MediaPluginConfig | undefined;
  return { media, label, run: () => pickFiles(input, config?.accept) };
}

export function attachMenu(input: NpChatInput) {
  const { messages: m, form } = input;
  const { attach } = formParts(form);
  const markdown = writesMarkdown(form);
  const files = input.filesButton ? undefined : mediaAction(input);
  if (!markdown && attach.length === 0 && !files) return nothing;
  // With a choice (photo quality) the panel opens, else the file picker
  const openFiles = () => {
    if (files?.media.setting) input._filesOpen = true;
    else files?.run();
  };
  return html`<np-menu-button label=${m.attach}>
    <span slot="icon">${icon('add')}</span>
    ${files ? menuItem(files.label, openFiles, 'image') : nothing}
    ${
      markdown
        ? menuItem(
            input._formatting ? m.hideFormatting : m.formatting,
            () => {
              input._formatting = !input._formatting;
              input._box?.focus();
            },
            'format'
          )
        : nothing
    }
    ${attach.map((field) =>
      menuItem(
        fieldLabel(input, field),
        () => void input._openField(field),
        PLUGIN_ICONS[field.uiPlugin]
      )
    )}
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

/** The system's file picker; the files picked wait with the message */
function pickFiles(input: NpChatInput, accept?: readonly string[]): void {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.multiple = true;
  if (accept?.length) picker.accept = accept.join(',');
  picker.onchange = () => void input._keep([...(picker.files ?? [])]);
  picker.click();
}

/**
 * Photos and files as a button of their own (`files-button`): the media plugin's Add media panel,
 * as the long text field shows it (its icon, button, drop zone and photo quality), but the files
 * wait with the message instead of uploading
 */
export function filesPanel(input: NpChatInput) {
  const files = input.filesButton ? mediaAction(input) : undefined;
  if (!files) return nothing;
  const { media, label, run } = files;
  if (!media.setting) {
    return html`<button
      type="button"
      class="files np-icon-button"
      part="button"
      title=${label}
      aria-label=${label}
      @click=${run}
    >
      ${iconOrText(media.icon)}
    </button>`;
  }
  const action: PanelFieldAction = {
    icon: media.icon,
    label,
    runLabel: media.runLabel,
    setting: media.setting,
    run,
    dropLabel: media.dropLabel,
    dropFiles: (dropped) => input._keep(dropped),
  };
  return html`<np-field-action-panel .action=${action}></np-field-action-panel>`;
}

/** Photos and files from the + menu: the same panel's drop zone and photo quality, in a dialog */
export function filesDialog(input: NpChatInput) {
  const files = input._filesOpen ? mediaAction(input) : undefined;
  const setting = files?.media.setting;
  if (!files || !setting) return nothing;
  const close = () => {
    input._filesOpen = false;
  };
  return html`<np-dialog open heading=${files.label} @close=${close}>
    <np-drop-zone
      pick="none"
      label=${files.media.runLabel ?? files.label}
      hint=${files.media.dropLabel ?? ''}
      @choose=${() => {
        close();
        files.run();
      }}
      @files=${(e: CustomEvent<File[]>) => {
        close();
        void input._keep(e.detail);
      }}
    ></np-drop-zone>
    <np-choice-list
      label=${setting.label}
      hint=${setting.hint ?? ''}
      value=${setting.value}
      .options=${setting.options}
      @change=${(e: CustomEvent<string>) => setting.onChange(e.detail)}
    ></np-choice-list>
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
