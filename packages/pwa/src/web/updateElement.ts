/**
 * <nostr-post-update>: "A new version is available" at the bottom of the screen, with Reload
 * and Later, when a new version of the app is ready (`registerServiceWorker`). Nothing reloads
 * until the user chooses Reload; Later hides it until the next new version (the app also starts
 * with the new version next time). Parts: `container`, `button`, `primary`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { pwaUpdates, type UpdateState } from '../browser/updates';
import { DEFAULT_UPDATE_MESSAGES, type UpdateMessages } from './updateMessages';
import { updateStyles } from './updateStyles';

@customElement('nostr-post-update')
export class NostrPostUpdate extends NpElement {
  static override styles = [...npStyles, updateStyles];

  @property({ attribute: false }) messages: Partial<UpdateMessages> = {};
  @state() _state: UpdateState = pwaUpdates().state();
  @state() _later = false;
  _stop?: () => void;

  get _m(): UpdateMessages {
    return { ...DEFAULT_UPDATE_MESSAGES, ...this.messages };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = pwaUpdates().subscribe((next) => {
      this._state = next;
    });
    this._state = pwaUpdates().state();
  }

  override disconnectedCallback(): void {
    this._stop?.();
    super.disconnectedCallback();
  }

  override render() {
    const m = this._m;
    if (this._state === 'none' || (this._state === 'available' && this._later)) return nothing;
    if (this._state === 'applying') {
      return html`<div class="np-snackbar" part="container" role="status">
        <span>${m.applying}</span>
      </div>`;
    }
    return html`<div class="np-snackbar" part="container" role="status">
      <span>${m.available}</span>
      <button
        type="button"
        class="np-button np-text np-small"
        part="button"
        @click=${() => {
          this._later = true;
        }}
      >
        ${m.later}
      </button>
      <button
        type="button"
        class="np-button np-filled np-small"
        part="button primary"
        @click=${() => pwaUpdates().apply()}
      >
        ${m.reload}
      </button>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-update': NostrPostUpdate;
  }
}
