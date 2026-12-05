/** Starting a chat: with people, or a public channel */

import '@nostr-post/ui/web/dialog';
import { html, nothing } from 'lit';
import type { ChatTransport, TransportId } from '../types';
import { transportName } from './chatHeader';
import type { ChatMessages } from './chatMessages';

export interface NewChatContext {
  messages: ChatMessages;
  create: readonly string[];
  transports: readonly ChatTransport[];
  defaultTransport: TransportId | 'auto';
  error: string;
  /** Out of the way while the chat starts: the signer may ask, and a dialog would cover it */
  hidden: boolean;
  on: {
    start: (people: string, title: string) => void;
    channel: (title: string, about: string) => void;
    open: (target: string) => void;
    prefer: (transport: TransportId | 'auto') => void;
    close: () => void;
  };
}

const submit = (run: (values: (name: string) => string) => void) => (e: SubmitEvent) => {
  e.preventDefault();
  const data = new FormData(e.target as HTMLFormElement);
  run((name) => String(data.get(name) ?? '').trim());
};

const field = (name: string, label: string, hint = '', required = false) =>
  html`<label class="np-field">
    <span class="np-label">${label}</span>
    <input class="np-input" part="input" name=${name} ?required=${required} />
    ${hint ? html`<span class="np-hint">${hint}</span>` : nothing}
  </label>`;

const button = (label: string) =>
  html`<button type="submit" class="np-button np-filled" part="button primary">${label}</button>`;

const people = ({ messages: m, create, transports, defaultTransport, on }: NewChatContext) =>
  html`<form class="form" @submit=${submit((v) => on.start(v('people'), v('title')))}>
    ${field('people', m.people, m.peopleHint, true)}
    ${create.includes('group') ? field('title', m.groupTitle) : nothing}
    <label class="np-field">
      <span class="np-label">${m.defaultTransport}</span>
      <select
        class="np-input"
        part="input"
        @change=${(e: Event) => on.prefer((e.target as HTMLSelectElement).value)}
      >
        <option value="auto" ?selected=${defaultTransport === 'auto'}>${m.automatic}</option>
        ${transports
          .filter((t) => t.level !== 'public')
          .map(
            (t) =>
              html`<option value=${t.id} ?selected=${defaultTransport === t.id}>
                ${transportName(t.id, m)}
              </option>`
          )}
      </select>
    </label>
    ${button(m.create)}
  </form>`;

const channels = ({ messages: m, on }: NewChatContext) =>
  html`<form class="form" @submit=${submit((v) => on.open(v('target')))}>
      ${field('target', m.openChannel, m.channelHint, true)} ${button(m.openChannel)}
    </form>
    <hr class="np-divider" />
    <form class="form" @submit=${submit((v) => on.channel(v('title'), v('about')))}>
      ${field('title', m.newChannel, '', true)} ${field('about', m.about)} ${button(m.newChannel)}
    </form>`;

export const newChatDialog = (context: NewChatContext) => {
  const { messages: m, create, error, hidden, on } = context;
  const isPrivate = create.includes('dm') || create.includes('group');
  return html`<np-dialog .open=${!hidden} heading=${m.newChat} @close=${on.close}>
    ${error ? html`<div class="np-message np-error" role="alert">${error}</div>` : nothing}
    ${isPrivate ? people(context) : nothing}
    ${isPrivate && create.includes('channel') ? html`<hr class="np-divider" />` : nothing}
    ${create.includes('channel') ? channels(context) : nothing}
  </np-dialog>`;
};
