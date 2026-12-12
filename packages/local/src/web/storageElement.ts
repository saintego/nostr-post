/**
 * @stufftr/local/web/storage - <str-post-storage>: the storage manager (#455)
 *
 * What is kept on this device and how much space is left: the browser's estimate, whether it
 * keeps the data ("Keep data on this device" asks, `requestPersistentStorage`), the offline
 * cache's categories with their size and limit (editable with `.cache`), and the outbox. "Free
 * space" removes a category's events after the user confirms; own events and what they point to
 * go only once relays hold copies, and the outbox is always kept.
 */

import { StrElement, strStyles } from '@stufftr/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { requestPersistentStorage } from '../browser/indexedDb';
import { type KeptData, type KeptUsage, keptData, onKeptDataChange } from '../browser/keptData';
import { browserOutbox } from '../browser/runner';
import { type StorageEstimate, storageEstimate } from '../browser/storageEstimate';
import { evict, evictableIn, type StorageBudget } from '../budget';
import { type CategoryUsage, emptyUsage, type Usage } from '../cacheBackend';
import type { CacheStore } from '../cacheStore';
import type { OfflineCache } from '../idb/offlineCache';
import { pendingBytes } from '../item';
import { KEEP_CATEGORIES, type KeepCategory } from '../keepPlan';
import type { Outbox } from '../outbox';
import { DEFAULT_STORAGE_MESSAGES, type StorageMessages } from './storageMessages';
import { storageStyles } from './storageStyles';

const MB = 1024 * 1024;

@customElement('str-post-storage')
export class NostrPostStorage extends StrElement {
  static override styles = [...strStyles, storageStyles];

  /** The offline cache from `startOfflineCache()`: its store, and limits the user can change */
  @property({ attribute: false }) cache?: OfflineCache;
  /** Or only a cache store (no limits to change) */
  @property({ attribute: false }) store?: CacheStore;
  /** The outbox; default the browser's */
  @property({ attribute: false }) outbox?: Outbox;
  /** Overrides of DEFAULT_STORAGE_MESSAGES (e.g. translations) */
  @property({ type: Object, attribute: false }) messages: Partial<StorageMessages> = {};

  @state() _estimate?: StorageEstimate;
  @state() _usage: Usage = emptyUsage();
  @state() _budget?: StorageBudget;
  @state() _outbox = { count: 0, bytes: 0 };
  /** What apps keep here (`addKeptData`), with their size */
  @state() _kept: ReadonlyArray<{ data: KeptData; usage: KeptUsage }> = [];
  /** The category waiting for the user to confirm "Free space" */
  @state() _confirming?: KeepCategory;
  @state() _result = '';

  get _m(): StorageMessages {
    return { ...DEFAULT_STORAGE_MESSAGES, ...this.messages };
  }

  get _store(): CacheStore | undefined {
    return this.cache?.store ?? this.store;
  }

  _unfollow?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    void this._load();
    this._unfollow = onKeptDataChange(() => void this._load());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unfollow?.();
  }

  async _load(): Promise<void> {
    const none = { count: 0, bytes: 0 };
    const [estimate, usage, budget, items, kept] = await Promise.all([
      storageEstimate(),
      this._store?.backend.usage().catch(() => emptyUsage()) ?? Promise.resolve(emptyUsage()),
      this.cache?.budget().catch(() => undefined),
      (this.outbox ?? browserOutbox()).list().catch(() => []),
      Promise.all(
        keptData().map(async (data) => ({ data, usage: await data.usage().catch(() => none) }))
      ),
    ]);
    this._kept = kept;
    this._estimate = estimate;
    this._usage = usage;
    this._budget = budget;
    this._outbox = {
      count: items.length,
      bytes: items.reduce((sum, item) => sum + pendingBytes(item), 0),
    };
  }

  async _persist(): Promise<void> {
    await requestPersistentStorage();
    this._estimate = await storageEstimate();
  }

  /** Removes a category's events: those relays hold copies of, or with `all` every one */
  async _free(category: KeepCategory, all = false): Promise<void> {
    const store = this._store;
    if (!store) return;
    const lru = await store.backend.leastRecentlyUsed(category);
    const freed = await evict(store, all ? lru : evictableIn(lru));
    // Own events removed: the next load ahead fetches them again
    if (category === 'own') this.cache?.forgetCoverage();
    this._confirming = undefined;
    this._result = this._m.freed(freed.count, this._m.size(freed.bytes));
    await this._load();
  }

  async _setLimit(category: KeepCategory, megabytes: number): Promise<void> {
    if (!this.cache || !Number.isFinite(megabytes) || megabytes < 0) return;
    const budget = { ...(await this.cache.budget()), [category]: Math.round(megabytes * MB) };
    const freed = await this.cache.setBudget(budget);
    this._result = freed.count ? this._m.freed(freed.count, this._m.size(freed.bytes)) : '';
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
          : html`<p class="str-message str-info" part="hint">${m.evictionNote}</p>
              <div class="str-toolbar" part="actions">
                <button class="str-button str-small" part="button" @click=${() => this._persist()}>
                  ${m.persist}
                </button>
              </div>`
      }
    </div>`;
  }

  _renderConfirm(category: KeepCategory, usage: CategoryUsage) {
    const m = this._m;
    const onlyCopies = category === 'own' || category === 'referenced';
    return html`<div class="confirm str-message str-warning" part="content">
      <span>${m.confirmFree(category, usage.count, m.size(usage.bytes))}</span>
      <div class="str-toolbar" part="actions">
        <button
          class="str-button str-filled str-small ${onlyCopies ? '' : 'str-danger'}"
          part="button primary"
          @click=${() => this._free(category)}
        >
          ${onlyCopies ? m.removeHeld : m.remove}
        </button>
        ${
          onlyCopies
            ? html`<button
                class="str-button str-danger str-small"
                part="button"
                @click=${() => this._free(category, true)}
              >
                ${m.removeAll}
              </button>`
            : nothing
        }
        <button
          class="str-button str-text str-small"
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

  _renderLimit(category: KeepCategory) {
    const m = this._m;
    const limit = this._budget?.[category];
    if (limit === undefined) return nothing;
    if (!this.cache) return html`<span class="amount" part="hint">${m.limit(m.size(limit))}</span>`;
    return html`<label class="limit" part="label"
      >${m.limitLabel}
      <input
        class="str-input"
        part="input"
        type="number"
        min="0"
        step="1"
        .value=${String(Math.round(limit / MB))}
        @change=${(e: Event) =>
          this._setLimit(category, Number((e.target as HTMLInputElement).value))}
      />
      MB</label
    >`;
  }

  _renderCategory(category: KeepCategory) {
    const m = this._m;
    const usage = this._usage[category];
    const limit = this._budget?.[category];
    const over = limit !== undefined && usage.bytes > limit;
    return html`<li class="str-list-item" part="card">
      <span class="label" part="label">${m.categories[category]}</span>
      <span class="amount" part="hint">${m.amount(usage.count, m.size(usage.bytes))}</span>
      ${this._renderLimit(category)}
      <button
        class="str-button str-text str-small"
        part="button"
        ?disabled=${usage.count === 0}
        @click=${() => {
          this._confirming = category;
          this._result = '';
        }}
      >
        ${m.free}
      </button>
      ${over ? html`<span class="note full" part="hint">${m.overLimit(category)}</span>` : nothing}
      ${this._confirming === category ? this._renderConfirm(category, usage) : nothing}
    </li>`;
  }

  override render() {
    const m = this._m;
    return html`<div part="container">
      <h3 class="str-title" part="title">${m.heading}</h3>
      ${this._renderSummary()}
      <ul>
        ${this._store ? KEEP_CATEGORIES.map((c) => this._renderCategory(c)) : nothing}
        <li class="str-list-item" part="card">
          <span class="label" part="label">${m.outbox}</span>
          <span class="amount" part="hint"
            >${m.amount(this._outbox.count, m.size(this._outbox.bytes))}</span
          >
          <span class="str-badge" part="badge">${m.alwaysKept}</span>
        </li>
        ${this._kept.map(
          ({ data, usage }) => html`<li class="str-list-item" part="card">
            <span class="label" part="label">${m.kept[data.id] ?? data.label}</span>
            <span class="amount" part="hint">${m.amount(usage.count, m.size(usage.bytes))}</span>
            <span class="str-badge" part="badge">${m.alwaysKept}</span>
          </li>`
        )}
      </ul>
      ${this._result ? html`<p class="str-message str-success" part="hint">${this._result}</p>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-post-storage': NostrPostStorage;
  }
}
