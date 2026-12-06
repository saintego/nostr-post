/**
 * <nostr-post-composer>'s submit area and plugins' publish summaries. The publishing itself is
 * `@nostr-post/posts` (validateAndCoordinate, publishWithHooks, …).
 */

import type { NostrPostManifest } from '@nostr-post/core/types';
import { publishSummaries } from '@nostr-post/plugins/publish';
import type { PublishWithHooksResult } from '@nostr-post/posts';
import { html, type TemplateResult } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import '@nostr-post/local/web/spaces';
import type { ComposerMessages } from './composerMessages';
import { composerSpace, type SpaceComposer } from './composerSpace';

// ---------------------------------------------------------------------------
// Plugin beforePublish hooks
// ---------------------------------------------------------------------------

/**
 * Plugins' publish summaries (publishSummaryTagName), shown next to the publish
 * button: what their beforePublish hooks will publish, for the user to confirm.
 */
export const renderPublishSummaries = (
  manifest: NostrPostManifest,
  formData: Record<string, unknown>,
  onFieldChange: (fieldId: string, value: unknown) => void
): TemplateResult[] =>
  publishSummaries(manifest, formData).map(({ field, value, tagName }) => {
    const tag = unsafeStatic(tagName);
    return staticHtml`<${tag}
      .value=${value}
      .field=${field}
      @np-value-changed=${(e: CustomEvent) => onFieldChange(field.id, e.detail.value)}
    ></${tag}>`;
  });

/** What the composer says after publishing: success, and after-publish steps that failed */
export const publishedNotice = (
  published: PublishWithHooksResult,
  m: ComposerMessages
): { success: string; error?: string } => ({
  success: published.events.length ? m.published(published.events.length) : m.doneWithoutPost,
  error: published.afterPublishErrors.length
    ? m.afterPublishFailed(published.afterPublishErrors.map((e) => e.message))
    : undefined,
});

export interface SubmitAreaState {
  isSubmitting: boolean;
  isResolvingManifestRef: boolean;
  /** What's running while submitting, e.g. messages.stepHooks */
  step?: string;
  /** Why the last submit failed */
  error?: string;
  /** Labels of fields that failed validation */
  invalidFields: string[];
  messages: ComposerMessages;
  /** Set with the composer's `drafts`: saves the form as a draft */
  onSaveDraft?: () => void;
  /** Where it publishes to can be chosen when it publishes itself (`autoPublish`) */
  composer?: SpaceComposer & { autoPublish: boolean };
  /** Set with the composer's `schedule`: when to publish (unix seconds; undefined: now) */
  sendAt?: { value?: number; onChange: (value: number | undefined) => void };
}

/** A unix time as a `datetime-local` value, in the user's time zone */
const localInput = (seconds: number): string => {
  const date = new Date(seconds * 1000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/** "Publish at": a date and time, empty for now */
const renderSendAt = (sendAt: NonNullable<SubmitAreaState['sendAt']>, m: ComposerMessages) =>
  html`<label class="send-at">
    ${m.sendAt}
    <input
      class="np-input"
      part="input"
      type="datetime-local"
      .value=${sendAt.value === undefined ? '' : localInput(sendAt.value)}
      @change=${(e: Event) => {
        const { value } = e.target as HTMLInputElement;
        sendAt.onChange(value ? Math.floor(new Date(value).getTime() / 1000) : undefined);
      }}
    />
    <span class="np-hint">${m.sendAtHint}</span>
  </label>`;

/** The submit button with the running step, the last error and invalid fields next to it */
export const renderSubmitArea = (state: SubmitAreaState) => {
  const { messages: m, composer } = state;
  let label = m.submit;
  if (state.isSubmitting) label = m.submitting;
  else if (state.isResolvingManifestRef) label = m.loadingManifest;
  return html`
    ${
      composer?.autoPublish
        ? html`<nostr-post-destination
            exportparts="container, label, input"
            .value=${composerSpace(composer)}
            @destination-change=${(e: CustomEvent<string>) => (composer.space = e.detail)}
          ></nostr-post-destination>`
        : ''
    }
    ${state.sendAt ? renderSendAt(state.sendAt, m) : ''}
    <div class="composer-actions np-toolbar" part="actions">
      <button
        type="submit"
        class="np-button np-filled"
        part="button primary"
        ?disabled=${state.isSubmitting || state.isResolvingManifestRef}
      >
        ${label}
      </button>
      ${
        state.onSaveDraft
          ? html`<button
              type="button"
              class="np-button"
              part="button"
              ?disabled=${state.isSubmitting}
              @click=${state.onSaveDraft}
            >
              ${m.saveDraft}
            </button>`
          : ''
      }
      ${state.isSubmitting && state.step ? html`<span class="np-hint">${state.step}</span>` : ''}
    </div>
    ${
      state.invalidFields.length > 0
        ? html`<div class="np-message np-error" part="error" role="alert">
            ${m.invalidFields} ${state.invalidFields.join(', ')}
          </div>`
        : ''
    }
    ${state.error ? html`<div class="np-message np-error" part="error" role="alert">${state.error}</div>` : ''}
  `;
};
