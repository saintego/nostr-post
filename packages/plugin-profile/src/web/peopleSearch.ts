/**
 * @stufftr/plugin-profile - <str-people-search>
 *
 * A field for finding one person: on focus it lists those the user knows (`known`, then their
 * follows); typing narrows them and adds people found by name (`nearPeople`, `searchProfiles`);
 * a pasted npub, nprofile or hex key is that person. Each shows what tells them apart from
 * others of the same name (NIP-05 or zap address, the start of the npub) and whether the user
 * knows or follows them. With `selfLabel`, the user is offered too, first (e.g. "Note to self").
 * ↑/↓ choose, Enter picks, Esc closes.
 * Dispatches 'str-person-pick' with { detail: { pubkey, profile? } }, then clears itself.
 * Used by <str-profile-input> and chats' "New chat".
 */

import type { NostrProfile } from '@stufftr/signer';
import { StrElement, strStyles } from '@stufftr/ui/web';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { personFromText } from '../core';
import { mergePeople, nearPeople } from '../people';
import { type FoundProfile, personDetail, profileName, searchProfiles } from '../search';
import { DEFAULT_PROFILE_MESSAGES, type ProfileMessages } from './profileMessages';
import { renderAvatar } from './profileParts';
import { profileStyles } from './profileStyles';

/** Wait this long after typing before searching by name */
const SEARCH_DELAY_MS = 350;
const SHOWN = 12;

/** What 'str-person-pick' carries */
export interface PickedPerson {
  pubkey: string;
  profile?: NostrProfile;
}

@customElement('str-people-search')
export class StrPeopleSearch extends StrElement {
  static override styles = [...strStyles, profileStyles];

  /** Pubkeys listed first, most relevant first (e.g. those the user chats with) */
  @property({ attribute: false }) known: readonly string[] = [];
  /** Pubkeys not offered (e.g. those already picked) */
  @property({ attribute: false }) exclude: readonly string[] = [];
  /** Whose follows are listed; default: the signed-in user, if the app knows them */
  @property() self?: string;
  /** Relays for the search by name (NIP-50) */
  @property({ attribute: false }) searchRelays?: string[];
  @property({ attribute: false }) messages: Partial<ProfileMessages> = {};
  @property() placeholder?: string;
  /** Offer the user themselves (`self`), first, under this name (e.g. "Note to self") */
  @property() selfLabel?: string;
  /** How the people of `known` are marked; default `messages.known` */
  @property() knownLabel?: string;

  @state() _query = '';
  @state() _open = false;
  @state() _near: FoundProfile[] = [];
  @state() _found: FoundProfile[] = [];
  @state() _searching = false;
  @state() _error = '';
  @state() _active = 0;

  _timer?: ReturnType<typeof setTimeout>;
  /** Counts lookups, so an older, slower one doesn't replace a newer one's results */
  _lookups = 0;

  get _m(): ProfileMessages {
    return { ...DEFAULT_PROFILE_MESSAGES, ...this.messages };
  }

  /** The user, offered as `selfLabel`, when what's typed is in it */
  get _selfItem(): FoundProfile[] {
    const { self, selfLabel } = this;
    const text = this._query.trim().toLowerCase();
    if (!self || !selfLabel || (text && !selfLabel.toLowerCase().includes(text))) return [];
    return [{ pubkey: self, profile: {} }];
  }

  get _items(): FoundProfile[] {
    const excluded = new Set(this.exclude);
    return mergePeople(this._selfItem, this._near, this._found)
      .filter((p) => !excluded.has(p.pubkey))
      .slice(0, SHOWN);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._timer);
  }

  _pick(person: PickedPerson): void {
    this.dispatchEvent(
      new CustomEvent<PickedPerson>('str-person-pick', {
        detail: person,
        bubbles: true,
        composed: true,
      })
    );
    this._query = '';
    this._found = [];
    this._active = 0;
    void this._lookUp('');
  }

  async _lookUp(text: string): Promise<void> {
    const lookup = ++this._lookups;
    clearTimeout(this._timer);
    this._error = '';
    this._found = [];
    this._active = 0;
    // The search by name doesn't wait for the people the user knows
    const searching = text.trim().length >= 2;
    this._searching = searching;
    if (searching) {
      this._timer = setTimeout(() => void this._search(text, lookup), SEARCH_DELAY_MS);
    }
    const sources = { known: this.known, ...(this.self ? { self: this.self } : {}) };
    const near = await nearPeople(text, { ...sources, limit: SHOWN + this.exclude.length });
    if (lookup === this._lookups) this._near = near;
  }

  async _search(text: string, lookup: number): Promise<void> {
    try {
      // Shown as each relay answers
      const onFound = (found: FoundProfile[]) => {
        if (lookup === this._lookups) this._found = found;
      };
      const found = await searchProfiles(text, {
        ...(this.searchRelays ? { relays: this.searchRelays } : {}),
        onFound,
      });
      if (lookup === this._lookups) this._found = found;
    } catch (error) {
      if (lookup === this._lookups) {
        this._error = this._m.searchFailed(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (lookup === this._lookups) this._searching = false;
    }
  }

  _onInput(text: string): void {
    this._query = text;
    this._open = true;
    const pasted = personFromText(text);
    if (pasted) {
      this._pick({ pubkey: pasted.pubkey });
      return;
    }
    void this._lookUp(text);
  }

  _onFocus(): void {
    this._open = true;
    void this._lookUp(this._query);
  }

  _onKey(e: KeyboardEvent): void {
    const items = this._items;
    if (e.key === 'Escape' && this._open) {
      e.stopPropagation();
      this._open = false;
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this._open = true;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      this._active = (this._active + step + items.length) % Math.max(items.length, 1);
    } else if (e.key === 'Enter' && this._open && items[this._active]) {
      e.preventDefault();
      const { pubkey, profile } = items[this._active] as FoundProfile;
      this._pick({ pubkey, profile });
    }
  }

  _note(text: string) {
    return html`<div class="note">${text}</div>`;
  }

  _row({ pubkey, profile, relation }: FoundProfile, i: number) {
    const m = this._m;
    const isSelf = pubkey === this.self && !!this.selfLabel;
    const mark = isSelf
      ? ''
      : relation === 'known'
        ? (this.knownLabel ?? m.known)
        : relation === 'follows'
          ? m.follows
          : '';
    return html`<button
      type="button"
      class="result str-menu-item ${i === this._active ? 'str-active' : ''}"
      role="option"
      id=${`person-${i}`}
      aria-selected=${i === this._active ? 'true' : 'false'}
      tabindex="-1"
      @mousedown=${(e: Event) => e.preventDefault()}
      @click=${() => this._pick({ pubkey, profile })}
    >
      ${renderAvatar(profile)}
      <span class="who">
        <span class="name">${isSelf ? this.selfLabel : profileName(pubkey, profile)}</span>
        ${isSelf ? nothing : html`<span class="detail">${personDetail(pubkey, profile)}</span>`}
      </span>
      ${mark ? html`<span class="mark">${mark}</span>` : nothing}
    </button>`;
  }

  _renderList() {
    const m = this._m;
    const items = this._items;
    if (!this._open) return nothing;
    if (items.length === 0) {
      if (this._error)
        return html`<div class="results str-menu" part="menu">${this._note(this._error)}</div>`;
      if (this._searching)
        return html`<div class="results str-menu" part="menu">${this._note(m.searching)}</div>`;
      if (this._query.trim().length < 2) return nothing;
      return html`<div class="results str-menu" part="menu">${this._note(m.noResults)}</div>`;
    }
    return html`<div class="results str-menu" part="menu" role="listbox" id="people">
      ${items.map((person, i) => this._row(person, i))}
      ${this._searching ? this._note(m.searching) : nothing}
      ${this._error ? this._note(this._error) : nothing}
    </div>`;
  }

  override render() {
    const label = this.placeholder ?? this._m.searchPlaceholder;
    return html`<div class="search">
      <input
        class="str-input"
        part="input"
        type="search"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        aria-controls="people"
        aria-expanded=${this._open && this._items.length > 0 ? 'true' : 'false'}
        aria-activedescendant=${this._open && this._items.length > 0 ? `person-${this._active}` : ''}
        placeholder=${label}
        aria-label=${label}
        .value=${live(this._query)}
        @input=${(e: Event) => this._onInput((e.target as HTMLInputElement).value)}
        @focus=${() => this._onFocus()}
        @blur=${() => {
          this._open = false;
        }}
        @keydown=${(e: KeyboardEvent) => this._onKey(e)}
      />
      ${this._renderList()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'str-people-search': StrPeopleSearch;
  }
}
