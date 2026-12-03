/** Dialogs inside the conversation: an action's view, and adding people */

import '@nostr-post/ui/web/dialog';
import { html } from 'lit';
import type { ChatMessages } from './chatMessages';

export const actionDialog = (panel: { label: string; view: HTMLElement }, close: () => void) =>
  html`<np-dialog open heading=${panel.label} @close=${close}>${panel.view}</np-dialog>`;

export const inviteDialog = (
  m: ChatMessages,
  on: { add: (people: string) => void; close: () => void }
) => html`<np-dialog open heading=${m.addPerson} @close=${on.close}>
  <form
    class="choice"
    @submit=${(e: SubmitEvent) => {
      e.preventDefault();
      on.add(String(new FormData(e.target as HTMLFormElement).get('people') ?? ''));
    }}
  >
    <label class="np-field">
      <span class="np-label">${m.people}</span>
      <input class="np-input" name="people" required />
      <span class="np-hint">${m.peopleHint}</span>
    </label>
    <button type="submit" class="np-button np-filled">${m.add}</button>
  </form>
</np-dialog>`;
