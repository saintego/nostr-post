/**
 * <nostr-post-local-button>: "Queue (2)" next to a composer's Submit: how many posts and drafts
 * wait on this device, opening <nostr-post-local> in a dialog (#485). Edit in the queue fires
 * `outbox-edit` (it bubbles) and closes the dialog. Parts: `button`, `dialog`, `header`.
 */

import { getPublicKey, knownPublicKey, onKnownPublicKeyChange } from '@nostr-post/signer';
import { npExportParts } from '@nostr-post/ui';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import '@nostr-post/ui/web/dialog';
import { OUTBOX_CHANGED_EVENT } from './device';
import { DEFAULT_LOCAL_MESSAGES, type LocalMessages } from './localMessages';
import { browserOutbox } from './runner';

@customElement('nostr-post-local-button')
export class NostrPostLocalButton extends NpElement {
  static override styles = [...npStyles];

  /** Overrides of DEFAULT_LOCAL_MESSAGES (e.g. translations) */
  @property({ type: Object, attribute: false }) messages: Partial<LocalMessages> = {};

  @state() _count = 0;
  @state() _open = false;
  _stops: (() => void)[] = [];
  _reload = () => void this._load();

  override connectedCallback(): void {
    super.connectedCallback();
    this._stops = [browserOutbox().subscribe(this._reload), onKnownPublicKeyChange(this._reload)];
    window.addEventListener(OUTBOX_CHANGED_EVENT, this._reload);
    void this._load();
  }

  override disconnectedCallback(): void {
    for (const stop of this._stops.splice(0)) stop();
    window.removeEventListener(OUTBOX_CHANGED_EVENT, this._reload);
    super.disconnectedCallback();
  }

  /** Counts the known user's items: a badge never makes the signer ask who they are */
  async _load(): Promise<void> {
    const pubkey = knownPublicKey();
    const items = pubkey ? await browserOutbox().list(pubkey) : [];
    this._count = items.filter((item) => item.state !== 'published').length;
  }

  async _show(): Promise<void> {
    await import('./localElement');
    this._open = true;
    // The user asked to see their queue: the signer may say whose it is
    if (!knownPublicKey()) void getPublicKey().then(this._reload, () => {});
  }

  override render() {
    const m = { ...DEFAULT_LOCAL_MESSAGES, ...this.messages };
    return html`<button type="button" class="np-button np-text" part="button" @click=${() => this._show()}>
        ${m.queue(this._count)}
      </button>
      <np-dialog
        heading=${m.heading}
        exportparts="dialog, header, button"
        backdrop-close
        .open=${this._open}
        .messages=${{ close: m.close }}
        @close=${() => {
          this._open = false;
        }}
        @outbox-edit=${() => {
          this._open = false;
        }}
      >
        ${this._open ? html`<nostr-post-local exportparts=${npExportParts}></nostr-post-local>` : nothing}
      </np-dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-local-button': NostrPostLocalButton;
  }
}
