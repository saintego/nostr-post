/**
 * @nostr-post/local/web/sync - <nostr-post-sync>: syncing drafts and settings between the user's
 * devices (#466). Shows where sync is and asks what evolustr needs from the user: turn it on,
 * confirm the first time on a device, unlock (signer, passkey or recovery phrase), and the
 * choices when the vault on the relays changed. Give it `.sync` from `startEvolustrSync()`
 * (`@nostr-post/local/evolustr`).
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { EvolustrSync, SyncState, VaultChoice } from '../evolustr/evolustrSync';
import { DEFAULT_SYNC_MESSAGES, type SyncMessages } from './syncMessages';
import { syncStyles } from './syncStyles';

@customElement('nostr-post-sync')
export class NostrPostSync extends NpElement {
  static override styles = [...npStyles, syncStyles];

  /** The sync from `startEvolustrSync()` */
  @property({ attribute: false }) sync?: EvolustrSync;
  /** Overrides of DEFAULT_SYNC_MESSAGES (e.g. translations) */
  @property({ type: Object, attribute: false }) messages: Partial<SyncMessages> = {};

  @state() _state: SyncState = { state: 'off' };
  @state() _phrase = '';
  _unsubscribe?: () => void;

  get _m(): SyncMessages {
    return { ...DEFAULT_SYNC_MESSAGES, ...this.messages };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._listen();
  }

  override disconnectedCallback(): void {
    this._unsubscribe?.();
    super.disconnectedCallback();
  }

  override updated(changed: Map<string, unknown>): void {
    if (changed.has('sync')) this._listen();
  }

  _listen(): void {
    this._unsubscribe?.();
    if (!this.sync) return;
    this._state = this.sync.state();
    this._unsubscribe = this.sync.subscribe((next) => {
      this._state = next;
    });
  }

  _button(label: string, onClick: () => unknown, primary = false) {
    return html`<button
      type="button"
      class="np-button np-small ${primary ? 'np-filled' : ''}"
      part=${primary ? 'button primary' : 'button'}
      ?disabled=${!this.sync}
      @click=${onClick}
    >
      ${label}
    </button>`;
  }

  _phraseInput() {
    return html`<label part="label"
      >${this._m.phraseLabel}
      <input
        class="np-input"
        part="input"
        autocomplete="off"
        .value=${this._phrase}
        @input=${(e: Event) => {
          this._phrase = (e.target as HTMLInputElement).value;
        }}
    /></label>`;
  }

  /** The parts of what syncs, each switchable, when the app has more than one or any is off */
  _renderParts() {
    const parts = this.sync?.parts() ?? [];
    if (parts.length < 2 && parts.every((p) => p.on)) return nothing;
    return html`<fieldset class="parts" part="content">
      <legend class="note" part="hint">${this._m.partsHeading}</legend>
      ${parts.map(
        (p) => html`<label class="np-checkbox" part="label"
          ><input
            type="checkbox"
            .checked=${p.on}
            @change=${async (e: Event) => {
              await this.sync?.setPart(p.name, (e.target as HTMLInputElement).checked);
              this.requestUpdate();
            }}
          />${p.label}</label
        >`
      )}
    </fieldset>`;
  }

  _choose(choice: VaultChoice): void {
    void this.sync?.resolveVaultChange(
      choice,
      choice === 'restorePhrase' ? this._phrase : undefined
    );
  }

  _renderState() {
    const m = this._m;
    const s = this._state;
    const sync = this.sync;
    if (s.state === 'off') {
      return html`<span>${m.off}</span>
        <div class="np-toolbar" part="actions">${this._button(m.turnOn, () => sync?.turnOn(), true)}</div>`;
    }
    if (s.state === 'connecting' && s.slow) {
      return html`<span class="note" part="hint">${m.slow}</span>
        <div class="np-toolbar" part="actions">${this._button(m.turnOff, () => sync?.turnOff())}</div>`;
    }
    if (s.state === 'connecting')
      return html`<span class="note" part="hint">${s.otherTab ? m.otherTab : m.connecting}</span>`;
    if (s.state === 'ready') {
      return html`<span>${m.ready(s.status?.level === 'strong')}</span>
        ${this._renderParts()}
        <div class="np-toolbar" part="actions">${this._button(m.turnOff, () => sync?.turnOff())}</div>`;
    }
    if (s.state === 'needsUserAction') {
      const phrase = s.action === 'recoveryPhrase';
      return html`<span>${m.actions[s.action]}</span>
        ${phrase ? this._phraseInput() : nothing}
        <div class="np-toolbar" part="actions">
          ${this._button(m.unlock, () => sync?.unlock(phrase ? this._phrase : undefined), true)}
        </div>`;
    }
    if (s.state === 'vaultChanged') {
      return html`<span class="np-message np-warning" part="hint">${m.reasons[s.reason]}</span>
        ${s.advice === 'useAnotherDevice' ? html`<span>${m.useAnotherDevice}</span>` : nothing}
        ${s.options.includes('restorePhrase') ? this._phraseInput() : nothing}
        <div class="np-toolbar" part="actions">
          ${s.options.map((choice) => this._button(m.choices[choice], () => this._choose(choice)))}
        </div>`;
    }
    return html`<span class="np-message np-error" part="error">${s.message}</span>
      <div class="np-toolbar" part="actions">${this._button(m.retry, () => sync?.turnOn())}</div>`;
  }

  override render() {
    return html`<div class="body" part="container">
      <h3 class="np-title" part="title">${this._m.heading}</h3>
      ${this._renderState()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-sync': NostrPostSync;
  }
}
