/**
 * @nostr-post/plugin-profile - <np-profile-input>
 *
 * People picker: people the user knows and follows first, then found by name (NIP-50 search
 * relays), or a pasted npub/nprofile (<np-people-search>); each picked person can get a role
 * (suggestions from `metadata.roles`).
 * Accepts .value (Person[]) and .field (PostField).
 * Dispatches 'np-value-changed' with { detail: { value: Person[] | undefined } }.
 */

import type { PostField } from '@nostr-post/plugins/types';
import { fetchProfiles, type NostrProfile } from '@nostr-post/signer';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import { html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { fieldRoles, type Person, peopleOf, withoutPerson, withPerson } from '../core';
import { profileName } from '../search';
import './peopleSearch';
import type { PickedPerson } from './peopleSearch';
import { DEFAULT_PROFILE_MESSAGES, type ProfileMessages } from './profileMessages';
import { renderPersonName } from './profileParts';
import { profileStyles } from './profileStyles';

@customElement('np-profile-input')
export class NpProfileInput extends NpElement {
  static override styles = [...npStyles, profileStyles];

  @property({ type: Array }) value?: Person[];
  @property({ type: Object }) field?: PostField;
  @property({ type: Object }) messages: Partial<ProfileMessages> = {};

  /** Profiles of picked people, by pubkey */
  @state() _profiles = new Map<string, NostrProfile>();

  get _m(): ProfileMessages {
    return { ...DEFAULT_PROFILE_MESSAGES, ...this.messages };
  }

  get _people(): Person[] {
    return peopleOf(this.value);
  }

  override updated(changed: Map<string, unknown>): void {
    if (!changed.has('value')) return;
    const missing = this._people.map((p) => p.pubkey).filter((pk) => !this._profiles.has(pk));
    if (missing.length === 0) return;
    void fetchProfiles(missing).then((found) => {
      if (found.size > 0) this._profiles = new Map([...this._profiles, ...found]);
    });
  }

  _emit(people: Person[]): void {
    this.dispatchEvent(
      new CustomEvent('np-value-changed', {
        detail: { value: people.length > 0 ? people : undefined },
        bubbles: true,
        composed: true,
      })
    );
  }

  _pick({ pubkey, profile }: PickedPerson): void {
    if (profile) this._profiles = new Map([...this._profiles, [pubkey, profile]]);
    this._emit(withPerson(this._people, { pubkey }));
  }

  override render() {
    const m = this._m;
    const roles = fieldRoles(this.field);
    const relays = this.field?.metadata?.searchRelays;
    const searchRelays = Array.isArray(relays)
      ? relays.filter((r): r is string => typeof r === 'string')
      : undefined;
    return html`
      <div class="people">
        ${this._people.map((person) => {
          const profile = this._profiles.get(person.pubkey);
          const name = profileName(person.pubkey, profile);
          return html`
            <div class="person">
              ${renderPersonName(person.pubkey, profile)}
              <input
                class="role-input np-input"
                part="input"
                list="np-profile-roles"
                aria-label=${m.role}
                placeholder=${m.rolePlaceholder}
                .value=${person.role ?? ''}
                @change=${(e: Event) => {
                  const role = (e.target as HTMLInputElement).value.trim();
                  const { role: _old, ...rest } = person;
                  this._emit(
                    withPerson(
                      withoutPerson(this._people, person.pubkey),
                      role ? { ...rest, role } : rest
                    )
                  );
                }}
              />
              <button
                type="button"
                class="remove np-icon-button"
                part="button"
                aria-label=${m.remove(name)}
                @click=${() => this._emit(withoutPerson(this._people, person.pubkey))}
              >
                ×
              </button>
            </div>
          `;
        })}
      </div>
      <datalist id="np-profile-roles">
        ${roles.map((role) => html`<option value=${role}></option>`)}
      </datalist>
      <np-people-search
        .exclude=${this._people.map((p) => p.pubkey)}
        .searchRelays=${searchRelays}
        .messages=${this.messages}
        exportparts="input, menu"
        @np-person-pick=${(e: CustomEvent<PickedPerson>) => this._pick(e.detail)}
      ></np-people-search>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-profile-input': NpProfileInput;
  }
}
