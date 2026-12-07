/** Icons for Lit templates: `html\`<button class="np-icon-button">${icon('send')}</button>\`` */

import { html } from 'lit';
import { NP_ICON_VIEW_BOX, type NpIconName, npIcons } from '../icons';

export const icon = (name: NpIconName) =>
  html`<svg class="np-icon" viewBox=${NP_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
    <path d=${npIcons[name]}></path>
  </svg>`;

/** An icon by its name (`image`), else the text as it is (an emoji, a letter) */
export const iconOrText = (value: string) =>
  Object.hasOwn(npIcons, value) ? icon(value as NpIconName) : value;
