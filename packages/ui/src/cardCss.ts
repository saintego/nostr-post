/**
 * @stufftr/ui - The card primitive as CSS: `str-card` (+ `str-outlined`, `str-elevated`) and its
 * header row (`str-card-header` with `str-card-icon`, `str-card-title`, `str-card-subtitle`), part of
 * the primitives (`primitivesCss`)
 */

import { strClass } from './names';

const c = strClass;

export const cardRules = (): string => `
.${c.card} {
  display: flex;
  flex-direction: column;
  gap: var(--str-space-3);
  padding: var(--str-space-4);
  border: 1px solid transparent;
  border-radius: var(--str-radius-md);
  background: var(--str-color-surface-container-low);
  color: var(--str-color-on-surface);
}
.${c.card}.str-outlined {
  background: var(--str-color-surface);
  border-color: var(--str-color-outline-variant);
}
.${c.card}.str-elevated {
  background: var(--str-color-surface-container-low);
  box-shadow: var(--str-elevation-1);
}
.${c.cardHeader} {
  display: flex;
  align-items: center;
  gap: var(--str-space-3);
  min-width: 0;
}
.${c.cardIcon} {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--str-radius-full);
  background: var(--str-color-primary-container);
  color: var(--str-color-on-primary-container);
  font-size: var(--str-text-xl);
  line-height: 1;
}
.${c.cardTitle} {
  margin: 0;
  font-size: var(--str-text-lg);
  font-weight: 600;
  line-height: 1.3;
}
.${c.cardSubtitle} {
  margin: 0;
  color: var(--str-color-on-surface-variant);
  font-size: var(--str-text-sm);
  overflow-wrap: anywhere;
}
`;
