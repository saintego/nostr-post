/** Icons for Lit templates: `html\`<button class="str-icon-button">${icon('send')}</button>\`` */

import { html } from 'lit';
import { NP_ICON_VIEW_BOX, type StrIconName, strIcons } from '../icons';

export const icon = (name: StrIconName) =>
  html`<svg class="str-icon" viewBox=${NP_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
    <path d=${strIcons[name]}></path>
  </svg>`;

/** An icon by its name (`image`), else the text as it is (an emoji, a letter) */
export const iconOrText = (value: string) =>
  Object.hasOwn(strIcons, value) ? icon(value as StrIconName) : value;
