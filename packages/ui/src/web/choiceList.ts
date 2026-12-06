/**
 * <np-choice-list>: one of a few options, each with what it means (radio buttons with a
 * description), under a `label`, with a `hint` below. Plain data: `options` ({ value, label,
 * description? }) and `value`; fires `change` (detail: the value picked).
 */

import { html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { choiceListStyles } from './dropZoneStyles';
import { NpElement } from './npElement';
import { npStyles } from './styles';

export interface ChoiceOption {
  value: string;
  label: string;
  description?: string;
}

// Each list's radio buttons are a group of their own
let lists = 0;

@customElement('np-choice-list')
export class NpChoiceList extends NpElement {
  static override styles = [...npStyles, choiceListStyles];

  @property() label = '';
  @property() hint = '';
  @property() value = '';
  @property({ attribute: false }) options: readonly ChoiceOption[] = [];
  @property({ type: Boolean }) disabled = false;

  _name = `np-choice-${++lists}`;

  _pick(value: string): void {
    this.value = value;
    this.dispatchEvent(new CustomEvent('change', { detail: value, bubbles: true, composed: true }));
  }

  override render() {
    return html`<fieldset ?disabled=${this.disabled}>
        ${this.label ? html`<legend>${this.label}</legend>` : nothing}
        ${this.options.map(
          (option) => html`<label class="option">
            <input
              type="radio"
              name=${this._name}
              .value=${option.value}
              .checked=${option.value === this.value}
              @change=${() => this._pick(option.value)}
            />
            <span>${option.label}</span>
            ${option.description ? html`<span class="description">${option.description}</span>` : nothing}
          </label>`
        )}
      </fieldset>
      ${this.hint ? html`<p class="hint">${this.hint}</p>` : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-choice-list': NpChoiceList;
  }
}
