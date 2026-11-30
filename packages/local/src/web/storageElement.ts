/**
 * @nostr-post/local/web - <nostr-post-storage>: the storage manager (#455)
 *
 * What is kept on this device and how much space is left: the browser's estimate, whether it
 * keeps the data ("Keep data on this device" asks, `requestPersistentStorage`), the offline
 * cache's categories with their size, and the outbox. "Free space" removes a category's events
 * after the user confirms; the user's own events and the outbox are always kept.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  type CategoryUsage,
  evict,
  PROTECTED_CATEGORIES,
  recordsIn,
  usageByCategory,
} from '../budget';
import type { CachedRecord, CacheStore } from '../cacheStore';
import { pendingBytes } from '../item';
import type { KeepCategory } from '../keepPlan';
import type { Outbox } from '../outbox';
import { requestPersistentStorage } from './indexedDb';
import { browserOutbox } from './runner';
import { type StorageEstimate, storageEstimate } from './storageEstimate';
import { DEFAULT_STORAGE_MESSAGES, type StorageMessages } from './storageMessages';
import { storageStyles } from './storageStyles';

const CATEGORIES: readonly KeepCategory[] = ['own', 'followed', 'conversation', 'seen'];

@customElement('nostr-post-storage')
export class NostrPostStorage extends NpElement {
  static override styles = [...npStyles, storageStyles];

  /** The offline cache (e.g. `startOfflineCache().store`); without it only the outbox shows */
  @property({ attribute: false }) store?: CacheStore;
  /** The outbox; default the browser's */
  @property({ attribute: false }) outbox?: Outbox;
  /** Overrides of DEFAULT_STORAGE_MESSAGES (e.g. translations) */
  @property({ type: Object, attribute: false }) messages: Partial<StorageMessages> = {};

  @state() _estimate?: StorageEstimate;
  @state() _records: CachedRecord[] = [];
  @state() _outbox = { count: 0, bytes: 0 };
  /** The category waiting for the user to confirm "Free space" */
  @state() _confirming?: KeepCategory;
  @state() _result = '';

  get _m(): StorageMessages {
    return { ...DEFAULT_STORAGE_MESSAGES, ...this.messages };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void this._load();
  }

  async _load(): Promise<void> {
    const [estimate, records, items] = await Promise.all([
      storageEstimate(),
      this.store?.backend.all().catch(() => []) ?? Promise.resolve([]),
      (this.outbox ?? browserOutbox()).list().catch(() => []),
    ]);
    this._estimate = estimate;
    this._records = records;
    this._outbox = {
      count: items.length,
      bytes: items.reduce((sum, item) => sum + pendingBytes(item), 0),
    };
  }

  async _persist(): Promise<void> {
    await requestPersistentStorage();
    this._estimate = await storageEstimate();
  }

  async _free(category: KeepCategory): Promise<void> {
    if (!this.store) return;
    const freed = await evict(this.store, recordsIn(this._records, category));
    this._confirming = undefined;
    this._result = this._m.freed(freed.count, this._m.size(freed.bytes));
    await this._load();
  }

  _renderSummary() {
    const m = this._m;
    const e = this._estimate;
    const used =
      e?.usage !== undefined && e.quota !== undefined
        ? m.used(m.size(e.usage), m.size(e.quota))
        : m.unknownUsage;
    return html`<div class="summary" part="content">
      <span>${used}</span>
      ${
        e?.persisted
          ? html`<span class="note" part="hint">${m.persisted}</span>`
          : html`<p class="np-message np-info" part="hint">${m.evictionNote}</p>
              <div class="np-toolbar" part="actions">
                <button class="np-button np-small" part="button" @click=${() => this._persist()}>
                  ${m.persist}
                </button>
              </div>`
      }
    </div>`;
  }

  _renderConfirm(category: KeepCategory, usage: CategoryUsage) {
    const m = this._m;
    return html`<div class="confirm np-message np-warning" part="content">
      <span>${m.confirmFree(usage.count, m.size(usage.bytes))}</span>
      <div class="np-toolbar" part="actions">
        <button
          class="np-button np-filled np-danger np-small"
          part="button primary"
          @click=${() => this._free(category)}
        >
          ${m.remove}
        </button>
        <button
          class="np-button np-text np-small"
          part="button"
          @click=${() => {
            this._confirming = undefined;
          }}
        >
          ${m.cancel}
        </button>
      </div>
    </div>`;
  }

  _renderCategory(category: KeepCategory, usage: CategoryUsage) {
    const m = this._m;
    const kept = PROTECTED_CATEGORIES.includes(category);
    return html`<li class="np-list-item" part="card">
      <span class="label" part="label">${m.categories[category]}</span>
      <span class="amount" part="hint">${m.amount(usage.count, m.size(usage.bytes))}</span>
      ${
        kept
          ? html`<span class="np-badge" part="badge">${m.alwaysKept}</span>`
          : html`<button
              class="np-button np-text np-small"
              part="button"
              ?disabled=${usage.count === 0}
              @click=${() => {
                this._confirming = category;
                this._result = '';
              }}
            >
              ${m.free}
            </button>`
      }
      ${this._confirming === category ? this._renderConfirm(category, usage) : nothing}
    </li>`;
  }

  override render() {
    const m = this._m;
    const usage = usageByCategory(this._records);
    return html`<div part="container">
      <h3 class="np-title" part="title">${m.heading}</h3>
      ${this._renderSummary()}
      <ul>
        ${this.store ? CATEGORIES.map((c) => this._renderCategory(c, usage[c])) : nothing}
        <li class="np-list-item" part="card">
          <span class="label" part="label">${m.outbox}</span>
          <span class="amount" part="hint"
            >${m.amount(this._outbox.count, m.size(this._outbox.bytes))}</span
          >
          <span class="np-badge" part="badge">${m.alwaysKept}</span>
        </li>
      </ul>
      ${this._result ? html`<p class="np-message np-success" part="hint">${this._result}</p>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-storage': NostrPostStorage;
  }
}
