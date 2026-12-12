/**
 * <str-post-offline>: says the device is offline, and how many of the user's posts wait in the
 * outbox to go out when it's back (`@stufftr/local`). Hidden while online. `.outbox`: another
 * outbox than the browser's. Parts: `container`.
 */

import type { Outbox, OutboxItem } from '@stufftr/local';
import { browserOutbox, OUTBOX_CHANGED_EVENT } from '@stufftr/local/browser';
import { getPublicKey } from '@stufftr/signer';
import { StrElement, strStyles } from '@stufftr/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { DEFAULT_OFFLINE_MESSAGES, type OfflineMessages } from './offlineMessages';
import { offlineStyles } from './offlineStyles';

/** Waiting to go out (not a draft, not yet published) */
const waits = (item: OutboxItem) => item.state !== 'draft' && item.state !== 'published';

@customElement('str-post-offline')
export class NostrPostOffline extends StrElement {
  static override styles = [...strStyles, offlineStyles];

  @property({ attribute: false }) messages: Partial<OfflineMessages> = {};
  @property({ attribute: false }) outbox?: Outbox;
  @state() _online = typeof navigator === 'undefined' ? true : navigator.onLine;
  @state() _waiting = 0;

  _changed = () => {
    this._online = navigator.onLine;
    void this._count();
  };

  async _count(): Promise<void> {
    if (this._online) return;
    const pubkey = await getPublicKey().catch(() => undefined);
    const items = await (this.outbox ?? browserOutbox()).list(pubkey).catch(() => []);
    this._waiting = items.filter(waits).length;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    for (const type of ['online', 'offline', OUTBOX_CHANGED_EVENT]) {
      window.addEventListener(type, this._changed);
    }
    this._changed();
  }

  override disconnectedCallback(): void {
    for (const type of ['online', 'offline', OUTBOX_CHANGED_EVENT]) {
      window.removeEventListener(type, this._changed);
    }
    super.disconnectedCallback();
  }

  override updated(): void {
    this.hidden = this._online;
  }

  override render() {
    if (this._online) return nothing;
    return html`<div class="str-message str-warning" part="container" role="status">
      ${{ ...DEFAULT_OFFLINE_MESSAGES, ...this.messages }.offline(this._waiting)}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-post-offline': NostrPostOffline;
  }
}
