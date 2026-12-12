/**
 * <str-post-update>: "A new version is available" at the bottom of the screen, with Reload
 * and Later, when a new version of the app is ready (`registerServiceWorker`). Nothing reloads
 * until the user chooses Reload; Later hides it until the next new version (the app also starts
 * with the new version next time). Parts: `container`, `button`, `primary`.
 */

import { StrElement, strStyles } from '@stufftr/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { pwaUpdates, type UpdateState } from '../browser/updates';
import { DEFAULT_UPDATE_MESSAGES, type UpdateMessages } from './updateMessages';
import { updateStyles } from './updateStyles';

@customElement('str-post-update')
export class NostrPostUpdate extends StrElement {
  static override styles = [...strStyles, updateStyles];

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
      return html`<div class="str-snackbar" part="container" role="status">
        <span>${m.applying}</span>
      </div>`;
    }
    return html`<div class="str-snackbar" part="container" role="status">
      <span>${m.available}</span>
      <button
        type="button"
        class="str-button str-text str-small"
        part="button"
        @click=${() => {
          this._later = true;
        }}
      >
        ${m.later}
      </button>
      <button
        type="button"
        class="str-button str-filled str-small"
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
    'str-post-update': NostrPostUpdate;
  }
}
