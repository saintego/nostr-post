/** Icons for Lit templates: `html\`<button class="np-icon-button">${icon('send')}</button>\`` */

import { html } from 'lit';
import { type NpIconName, npIcons } from '../icons';

export const icon = (name: NpIconName) =>
  html`<svg class="np-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d=${npIcons[name]}></path>
  </svg>`;
