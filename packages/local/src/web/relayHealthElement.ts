/**
 * @nostr-post/local/web - <nostr-post-relay-health>: the notice when the user's relays dropped
 * some of their events (#454)
 *
 * With `.store` (the offline cache, `startOfflineCache().store`) it checks the signed-in user's
 * events on their relays when it's due (once a day, `healthCheckDue`), or show a given `.report`.
 * Per relay that dropped events: "Send them again" (back to that relay, after reading every relay
 * so nothing newer is overwritten; profiles, follow lists and relay lists only when ticked), "Use
 * another relay" (fires `relay-health-other` with `{ relay, missing }`: the app picks a relay and
 * can call `planReupload(report, { relays })`), and a link to `relay-page` (e.g. a paid relay's
 * page). It never picks or pays for a relay.
 */

import { knownPublicKey, type SignedEvent } from '@nostr-post/signer';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { CacheStore } from '../cacheStore';
import {
  type HealthReport,
  healthCheckDue,
  planReupload,
  type RelayReport,
  type ReuploadPlan,
  reupload,
  runRelayHealth,
} from '../relayHealth';
import { DEFAULT_RELAY_HEALTH_MESSAGES, type RelayHealthMessages } from './relayHealthMessages';
import { relayHealthStyles } from './relayHealthStyles';

/** Detail of `relay-health-other` */
export interface RelayHealthOtherDetail {
  relay: string;
  missing: SignedEvent[];
}

const lastCheckKey = (pubkey: string) => `nostr-post:relay-health:${pubkey}`;

const readLastCheck = (pubkey: string): number | undefined => {
  try {
    const value = Number(localStorage.getItem(lastCheckKey(pubkey)));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  } catch {
    return undefined;
  }
};

const saveLastCheck = (pubkey: string, at: number): void => {
  try {
    localStorage.setItem(lastCheckKey(pubkey), String(at));
  } catch {
    // private mode: the check just runs again next time
  }
};

/** What one relay's row is doing */
type RowState =
  | { step: 'idle' }
  | { step: 'busy' }
  | { step: 'choose'; plan: ReuploadPlan }
  | { step: 'done'; text: string };

@customElement('nostr-post-relay-health')
export class NostrPostRelayHealth extends NpElement {
  static override styles = [...npStyles, relayHealthStyles];

  /** The offline cache holding the user's events; checks run when due */
  @property({ attribute: false }) store?: CacheStore;
  /** A report to show (instead of, or after, a check) */
  @property({ attribute: false }) report?: HealthReport;
  /** Whose events; default the signed-in user (`knownPublicKey`) */
  @property() pubkey?: string;
  /** Page offering relays (e.g. a paid relay's), linked as "Find a relay" */
  @property({ attribute: 'relay-page' }) relayPage?: string;
  /** Seconds between checks; default once a day */
  @property({ type: Number }) every?: number;
  /** Overrides of DEFAULT_RELAY_HEALTH_MESSAGES (e.g. translations) */
  @property({ type: Object, attribute: false }) messages: Partial<RelayHealthMessages> = {};

  @state() _rows = new Map<string, RowState>();
  @state() _dismissed = new Set<string>();

  get _m(): RelayHealthMessages {
    return { ...DEFAULT_RELAY_HEALTH_MESSAGES, ...this.messages };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void this._checkIfDue();
  }

  async _checkIfDue(): Promise<void> {
    const pubkey = this.pubkey ?? knownPublicKey();
    if (!this.store || !pubkey) return;
    const now = Math.floor(Date.now() / 1000);
    if (!healthCheckDue(readLastCheck(pubkey), now, this.every)) return;
    saveLastCheck(pubkey, now);
    this.report = await runRelayHealth(this.store, pubkey).catch(() => this.report);
  }

  _setRow(relay: string, row: RowState): void {
    this._rows = new Map(this._rows).set(relay, row);
  }

  _reportFor(relay: string): HealthReport | undefined {
    const row = this.report?.relays.find((r) => r.relay === relay);
    return row && this.report ? { ...this.report, relays: [row] } : undefined;
  }

  async _sendAgain(relay: string): Promise<void> {
    const report = this._reportFor(relay);
    if (!report) return;
    this._setRow(relay, { step: 'busy' });
    const plan = await planReupload(report);
    const optional = plan.items.some((_, i) => !plan.ticked[i] && plan.states[i] === 'none');
    if (optional) this._setRow(relay, { step: 'choose', plan });
    else await this._send(relay, plan);
  }

  async _send(relay: string, plan: ReuploadPlan): Promise<void> {
    this._setRow(relay, { step: 'busy' });
    const results = await reupload(plan);
    const sent = new Set(results.filter((r) => r.status !== 'failed').map((r) => r.eventId)).size;
    const failed = new Set(results.filter((r) => r.status === 'failed').map((r) => r.eventId)).size;
    const newer = plan.states.filter((s) => s === 'newer').length;
    const m = this._m;
    const text = [m.sent(sent, failed), newer ? m.skippedNewer(newer) : ''].join(' ').trim();
    this._setRow(relay, { step: 'done', text });
  }

  _toggle(relay: string, plan: ReuploadPlan, index: number, on: boolean): void {
    const ticked = plan.ticked.map((t, i) => (i === index ? on : t));
    this._setRow(relay, { step: 'choose', plan: { ...plan, ticked } });
  }

  _otherRelay(report: RelayReport): void {
    this.dispatchEvent(
      new CustomEvent<RelayHealthOtherDetail>('relay-health-other', {
        detail: { relay: report.relay, missing: report.missing },
        bubbles: true,
        composed: true,
      })
    );
  }

  _renderChoose(relay: string, plan: ReuploadPlan) {
    const m = this._m;
    return html`<div class="optional" part="content">
      <span>${m.optionalHeading}</span>
      ${plan.items.map((item, i) =>
        item.kind !== 'other' && plan.states[i] === 'none'
          ? html`<label part="label"
              ><input
                type="checkbox"
                .checked=${plan.ticked[i] ?? false}
                @change=${(e: Event) =>
                  this._toggle(relay, plan, i, (e.target as HTMLInputElement).checked)}
              />${m.kinds[item.kind]}</label
            >`
          : nothing
      )}
      <div class="np-toolbar" part="actions">
        <button
          class="np-button np-filled np-small"
          part="button primary"
          @click=${() => this._send(relay, plan)}
        >
          ${m.confirm}
        </button>
      </div>
    </div>`;
  }

  _renderActions(report: RelayReport) {
    const m = this._m;
    return html`<div class="np-toolbar" part="actions">
      <button
        class="np-button np-filled np-small"
        part="button primary"
        @click=${() => this._sendAgain(report.relay)}
      >
        ${m.sendAgain}
      </button>
      <button class="np-button np-small" part="button" @click=${() => this._otherRelay(report)}>
        ${m.otherRelay}
      </button>
      ${
        this.relayPage
          ? html`<a
              class="np-button np-text np-small"
              part="button"
              href=${this.relayPage}
              target="_blank"
              rel="noopener"
              >${m.findRelay}</a
            >`
          : nothing
      }
      <button
        class="np-button np-text np-small"
        part="button"
        @click=${() => {
          this._dismissed = new Set(this._dismissed).add(report.relay);
        }}
      >
        ${m.dismiss}
      </button>
    </div>`;
  }

  _renderRelay(report: RelayReport) {
    const m = this._m;
    const row = this._rows.get(report.relay) ?? { step: 'idle' };
    return html`<div class="relay np-message np-warning" part="card">
      <span part="title">${m.dropped(report.relay, report.missing.length)}</span>
      ${
        report.finding
          ? html`<span class="finding" part="hint">${m.known} ${report.finding.note}</span>`
          : nothing
      }
      ${row.step === 'idle' ? this._renderActions(report) : nothing}
      ${row.step === 'busy' ? html`<span part="hint">${m.sending}</span>` : nothing}
      ${row.step === 'choose' ? this._renderChoose(report.relay, row.plan) : nothing}
      ${row.step === 'done' ? html`<span part="hint">${row.text}</span>` : nothing}
    </div>`;
  }

  override render() {
    const dropped = (this.report?.relays ?? []).filter(
      (r) => r.answered && r.missing.length > 0 && !this._dismissed.has(r.relay)
    );
    if (dropped.length === 0) return nothing;
    return html`<div part="container">${dropped.map((r) => this._renderRelay(r))}</div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-relay-health': NostrPostRelayHealth;
  }
}
