/** Dialogs inside the conversation (an action's view, adding people), and the offer to upgrade */

import '@stufftr/ui/web/dialog';
import { html } from 'lit';
import type { ChatMessages } from './chatMessages';

export const actionDialog = (panel: { label: string; view: HTMLElement }, close: () => void) =>
  html`<str-dialog open heading=${panel.label} @close=${close}>${panel.view}</str-dialog>`;

export const inviteDialog = (
  m: ChatMessages,
  on: { add: (people: string) => void; close: () => void }
) => html`<str-dialog open heading=${m.addPerson} @close=${on.close}>
  <form
    class="choice"
    @submit=${(e: SubmitEvent) => {
      e.preventDefault();
      on.add(String(new FormData(e.target as HTMLFormElement).get('people') ?? ''));
    }}
  >
    <label class="str-field">
      <span class="str-label">${m.people}</span>
      <input class="str-input" name="people" required />
      <span class="str-hint">${m.peopleHint}</span>
    </label>
    <button type="submit" class="str-button str-filled">${m.add}</button>
  </form>
</str-dialog>`;

export const upgradeOffer = (m: ChatMessages, use: () => void) => html`<div
  class="notice str-message str-success"
>
  <p>${m.upgradeText}</p>
  <button type="button" class="str-button str-tonal str-small" part="button" @click=${use}>
    ${m.upgrade}
  </button>
</div>`;
