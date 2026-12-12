/**
 * <str-post-local>: everything kept on this device, in one place (#485): the outbox queue and
 * storage, and sync and relay health when the app turned them on (`runningParts`).
 * Parts: `container`, and those of the elements inside.
 */

import { strExportParts } from '@stufftr/ui';
import { StrElement, strStyles } from '@stufftr/ui/web';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './outboxElement';
import './relayHealthElement';
import './storageElement';
import './syncElement';
import { onRunningPartsChange, runningParts } from '../browser/running';

@customElement('str-post-local')
export class NostrPostLocal extends StrElement {
  static override styles = [
    ...strStyles,
    css`
      .sections {
        display: grid;
        gap: var(--str-space-6);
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
      <str-post-outbox exportparts=${strExportParts} ?no-edit=${this.noEdit}></str-post-outbox>
      ${sync ? html`<str-post-sync exportparts=${strExportParts} .sync=${sync}></str-post-sync>` : nothing}
      <str-post-storage exportparts=${strExportParts} .cache=${cache}></str-post-storage>
      ${
        cache
          ? html`<str-post-relay-health
              exportparts=${strExportParts}
              show-status
              .store=${cache.store}
            ></str-post-relay-health>`
          : nothing
      }
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-post-local': NostrPostLocal;
  }
}
