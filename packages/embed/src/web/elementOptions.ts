/**
 * A component's attributes as a form (<nostr-post-fields>), read from the attributes the element
 * declares: one added to a component shows up here by itself. Also attributes typed as text.
 */

import type { NostrPostManifest, PostField } from '@nostr-post/core/types';

type Declared = { type?: unknown; state?: boolean; attribute?: unknown };
type Kind = 'boolean' | 'string' | 'number' | 'list' | 'json';

const KINDS = new Map<unknown, Kind>([
  [Boolean, 'boolean'],
  [String, 'string'],
  [undefined, 'string'],
  [Number, 'number'],
  [Array, 'list'],
  [Object, 'json'],
]);

export interface ElementOption {
  /** The attribute's name */
  name: string;
  kind: Kind;
}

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

const HINTS: Partial<Record<Kind, string>> = { list: 'One per line', json: 'JSON' };

export const optionsManifest = (options: readonly ElementOption[]): NostrPostManifest =>
  ({
    id: 'nostr-post-embed-options',
    version: '1',
    linkManifest: false,
    metadata: { name: 'Options' },
    fields: options.map(
      ({ name, kind }): PostField => ({
        id: name,
        type: kind === 'boolean' || kind === 'number' ? kind : 'string',
        uiPlugin: kind === 'list' || kind === 'json' ? 'textarea' : '',
        mapTo: [],
        metadata: { label: name.replace(/-/g, ' '), description: HINTS[kind] },
      })
    ),
  }) as unknown as NostrPostManifest;

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** Numbers in a list stay numbers (kinds) */
const item = (text: string): string | number => (/^\d{1,9}$/.test(text) ? Number(text) : text);

/** The form's values as attributes */
export function optionsToAttributes(
  options: readonly ElementOption[],
  value: Readonly<Record<string, unknown>>
): Record<string, string> {
  return Object.fromEntries(
    options.flatMap(({ name, kind }): [string, string][] => {
      const v = value[name];
      if (v === undefined || v === '' || v === false || v === null) return [];
      if (kind === 'boolean') return [[name, '']];
      if (kind === 'list') return [[name, JSON.stringify(lines(String(v)).map(item))]];
      return [[name, String(v)]];
    })
  );
}

/** Attributes as the form's values (to start from them) */
export function attributesToOptions(
  options: readonly ElementOption[],
  attributes: Readonly<Record<string, string>>
): Record<string, unknown> {
  return Object.fromEntries(
    options.flatMap(({ name, kind }): [string, unknown][] => {
      const v = attributes[name];
      if (v === undefined) return [];
      if (kind === 'boolean') return [[name, true]];
      if (kind !== 'list') return [[name, v]];
      return [[name, (JSON.parse(v) as unknown[]).join('\n')]];
    })
  );
}

/** Attributes typed as text, one per line: `limit=5`, or just `editable` for a yes/no one */
export const parseAttributes = (text: string): Record<string, string> =>
  Object.fromEntries(
    lines(text).map((line): [string, string] => {
      const at = line.indexOf('=');
      if (at < 0) return [line, ''];
      return [
        line.slice(0, at).trim(),
        line
          .slice(at + 1)
          .trim()
          .replace(/^"(.*)"$/, '$1'),
      ];
    })
  );
