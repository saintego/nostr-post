/** The attributes an element declares: one added to a component shows up in its form by itself */

import type { ElementOption, OptionKind } from '../options';

type Declared = { type?: unknown; state?: boolean; attribute?: unknown };

const KINDS = new Map<unknown, OptionKind>([
  [Boolean, 'boolean'],
  [String, 'string'],
  [undefined, 'string'],
  [Number, 'number'],
  [Array, 'list'],
  [Object, 'json'],
]);

/** The attributes an element takes; [] until it's defined */
export function elementOptions(tagName: string): ElementOption[] {
  const declared = (
    customElements.get(tagName) as unknown as
      | { elementProperties?: Map<PropertyKey, Declared> }
      | undefined
  )?.elementProperties;
  return [...(declared?.entries() ?? [])].flatMap(([key, d]) => {
    const kind = KINDS.get(d.type);
    if (d.state || d.attribute === false || !kind || String(key).startsWith('_')) return [];
    const name = typeof d.attribute === 'string' ? d.attribute : String(key).toLowerCase();
    return [{ name, kind }];
  });
}
