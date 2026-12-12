/** Template parts the chat elements share */

import { html, type TemplateResult } from 'lit';

export const avatar = (name: string, picture?: string): TemplateResult =>
  picture
    ? html`<img
        class="str-avatar"
        part="avatar"
        src=${picture}
        alt=""
        loading="lazy"
        referrerpolicy="no-referrer"
      />`
    : html`<span class="str-avatar" part="avatar" aria-hidden="true"
        >${[...name.replace(/^npub1/, '')][0]?.toUpperCase() ?? ''}</span
      >`;

export const clock = (seconds: number): string =>
  new Date(seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const startOfDay = (date: Date): number =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Today", "Yesterday", or the date */
export const dayName = (seconds: number, names: { today: string; yesterday: string }): string => {
  const date = new Date(seconds * 1000);
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / DAY_MS);
  if (days === 0) return names.today;
  return days === 1 ? names.yesterday : date.toLocaleDateString([], { dateStyle: 'medium' });
};
