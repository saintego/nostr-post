/**
 * <str-account-switcher>: the active account's picture as a button; it opens the list of accounts
 * (`.accounts`), the active one marked (`active`, its id). Fires `account-select` and
 * `account-remove` (detail: the id) and `account-add`. Parts: `avatar`, `button`, `dialog`,
 * `card`, `badge`.
 */

import { css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  type AccountSwitcherMessages,
  DEFAULT_ACCOUNT_SWITCHER_MESSAGES,
} from './accountSwitcherMessages';
import './dialog';
import { StrElement } from './strElement';
import { strStyles } from './styles';

export {
  type AccountSwitcherMessages,
  DEFAULT_ACCOUNT_SWITCHER_MESSAGES,
} from './accountSwitcherMessages';

export interface AccountItem {
  id: string;
  name: string;
  picture?: string;
  /** Shown under the name, e.g. why it needs the user */
  detail?: string;
  /** New messages or other news */
  unread?: number;
}

@customElement('str-account-switcher')
export class StrAccountSwitcher extends StrElement {
  static override styles = [
    ...strStyles,
    css`
      :host {
        display: inline-block;
      }
      .open {
        position: relative;
        padding: 0;
        border: 0;
        border-radius: var(--str-radius-full);
        background: none;
        font: inherit;
        cursor: pointer;
      }
      .open:focus-visible {
        outline: none;
        box-shadow: var(--str-focus-ring);
      }
      .open .str-badge {
        position: absolute;
        inset-block-start: -0.3em;
        inset-inline-end: -0.3em;
      }
      .row {
        display: flex;
        align-items: center;
      }
      .text {
        flex: 1;
        min-width: 0;
      }
    `,
  ];

  @property({ attribute: false }) accounts: readonly AccountItem[] = [];
  /** The active account's id */
  @property() active = '';
  /** Without "Add account" and removing */
  @property({ type: Boolean, attribute: 'no-edit' }) noEdit = false;
  @property({ attribute: false }) messages?: Partial<AccountSwitcherMessages>;

  @state() _open = false;

  _fire(name: string, detail?: string): void {
    if (name !== 'account-remove') this._open = false;
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  _avatar({ name, picture }: AccountItem): TemplateResult {
    return picture
      ? html`<img class="str-avatar" part="avatar" src=${picture} alt="" referrerpolicy="no-referrer" />`
      : html`<span class="str-avatar" part="avatar" aria-hidden="true"
          >${[...name][0]?.toUpperCase() ?? ''}</span
        >`;
  }

  _badge(unread: number | undefined, m: AccountSwitcherMessages) {
    return unread
      ? html`<span class="str-badge str-primary" part="badge" aria-label=${m.unread(unread)}
          >${unread}</span
        >`
      : nothing;
  }

  _row(account: AccountItem, m: AccountSwitcherMessages) {
    const isActive = account.id === this.active;
    return html`<div class="row">
      <button
        type="button"
        class="str-list-item ${isActive ? 'str-active' : ''}"
        part="card"
        aria-current=${isActive ? 'true' : 'false'}
        @click=${() => this._fire('account-select', account.id)}
      >
        ${this._avatar(account)}
        <span class="text"
          >${account.name}${account.detail ? html`<br /><small>${account.detail}</small>` : nothing}</span
        >
        ${isActive ? html`<span class="str-badge" part="badge">${m.active}</span>` : this._badge(account.unread, m)}
      </button>
      ${
        this.noEdit
          ? nothing
          : html`<button
              type="button"
              class="str-icon-button"
              part="button"
              aria-label=${m.remove(account.name)}
              title=${m.remove(account.name)}
              @click=${() => this._fire('account-remove', account.id)}
            >
              ✕
            </button>`
      }
    </div>`;
  }

  override render() {
    const m = { ...DEFAULT_ACCOUNT_SWITCHER_MESSAGES, ...this.messages };
    const active = this.accounts.find((a) => a.id === this.active);
    const others = this.accounts.filter((a) => a !== active);
    const unread = others.reduce((sum, a) => sum + (a.unread ?? 0), 0);
    return html`<button
        type="button"
        class="open"
        part="button"
        aria-label=${active ? `${m.accounts}: ${active.name}` : m.accounts}
        aria-haspopup="dialog"
        @click=${() => {
          this._open = true;
        }}
      >
        ${this._avatar(active ?? { id: '', name: '?' })} ${this._badge(unread, m)}
      </button>
      <str-dialog
        heading=${m.accounts}
        backdrop-close
        .open=${this._open}
        exportparts="dialog, header"
        @close=${() => {
          this._open = false;
        }}
      >
        ${this.accounts.map((account) => this._row(account, m))}
        ${
          this.noEdit
            ? nothing
            : html`<div class="str-dialog-actions">
                <button
                  type="button"
                  class="str-button str-tonal"
                  part="button"
                  @click=${() => this._fire('account-add')}
                >
                  ${m.add}
                </button>
              </div>`
        }
      </str-dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-account-switcher': StrAccountSwitcher;
  }
}
