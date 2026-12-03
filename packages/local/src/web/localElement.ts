/**
 * <nostr-post-local>: everything kept on this device, in one place (#485): the outbox queue, and
 * the storage manager, relay health and sync when the app turned them on (`runningParts`).
 * Parts: `container`, and those of the elements inside.
 */

import { npExportParts } from '@nostr-post/ui';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './outboxElement';
import './relayHealthElement';
import './storageElement';
import './syncElement';
import { onRunningPartsChange, runningParts } from './running';

@customElement('nostr-post-local')
export class NostrPostLocal extends NpElement {
  static override styles = [
    ...npStyles,
    css`
      .sections {
        display: grid;
        gap: var(--np-space-6);
      }
    `,
  ];

  /** Leaves out drafts' Edit: no composer here opens them */
  @property({ type: Boolean, attribute: 'no-edit' }) noEdit = false;

  _stop?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = onRunningPartsChange(() => this.requestUpdate());
  }

  override disconnectedCallback(): void {
    this._stop?.();
    super.disconnectedCallback();
  }

  override render() {
    const { cache, sync } = runningParts();
    return html`<div class="sections" part="container">
      <nostr-post-outbox exportparts=${npExportParts} ?no-edit=${this.noEdit}></nostr-post-outbox>
      ${sync ? html`<nostr-post-sync exportparts=${npExportParts} .sync=${sync}></nostr-post-sync>` : nothing}
      ${
        cache
          ? html`<nostr-post-storage exportparts=${npExportParts} .cache=${cache}></nostr-post-storage>
              <nostr-post-relay-health
                exportparts=${npExportParts}
                show-status
                .store=${cache.store}
              ></nostr-post-relay-health>`
          : nothing
      }
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-local': NostrPostLocal;
  }
}
