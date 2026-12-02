/**
 * What syncs between the user's devices, in named parts (#466): the app defines them (drafts,
 * presets, …), each on or off by default, and the user can switch any of them off (or on). Pure
 * functions; the choices are kept by the caller.
 */

import { looksSecret, type SyncsSetting } from './settings';
import { type SyncsItem, syncsDrafts } from './sync';

/** One part of what syncs: outbox items, settings, or both */
export interface SyncPart {
  /** Shown to the user */
  label: string;
  /** The outbox items it syncs */
  items?: SyncsItem;
  /** The settings it syncs, by name */
  settings?: SyncsSetting;
  /** On unless the user turns it off (default true); `false`: off until they turn it on */
  on?: boolean;
  /**
   * Its settings that are secrets (API keys, passwords), by name, with the label the user sees:
   * they sync with a warning, and the user can keep each on this device. Settings named like a
   * secret (`looksSecret`) count too.
   */
  secrets?: Readonly<Record<string, string>>;
}

export type SyncParts = Readonly<Record<string, SyncPart>>;

/** The user's choices, by part name; a part not in it follows its default */
export type PartChoices = Readonly<Record<string, boolean>>;

/** Drafts only */
export const DEFAULT_SYNC_PARTS: SyncParts = { drafts: { label: 'Drafts', items: syncsDrafts } };

/** Whether a part is on: the user's choice, else its default */
export const isPartOn = (parts: SyncParts, choices: PartChoices, name: string): boolean =>
  choices[name] ?? parts[name]?.on ?? true;

/** Each part with whether it's on, for a list the user can change */
export const partList = (
  parts: SyncParts,
  choices: PartChoices
): Array<{ name: string; label: string; on: boolean }> =>
  Object.entries(parts).map(([name, part]) => ({
    name,
    label: part.label,
    on: isPartOn(parts, choices, name),
  }));

/** A secret setting (`SyncPart.secrets`, or named like one): its label, else undefined */
export function secretLabel(parts: SyncParts, name: string): string | undefined {
  for (const part of Object.values(parts)) {
    const label = part.secrets?.[name];
    if (label) return label;
  }
  return looksSecret(name) ? name : undefined;
}

/**
 * Which items and settings sync, from the parts that are on; `localOnly`: settings the user keeps
 * on this device
 */
export function syncRules(
  parts: SyncParts,
  choices: PartChoices,
  localOnly: ReadonlySet<string> = new Set()
): { item: SyncsItem; setting: SyncsSetting } {
  const on = Object.entries(parts)
    .filter(([name]) => isPartOn(parts, choices, name))
    .map(([, part]) => part);
  return {
    item: (item) => on.some((p) => p.items?.(item) ?? false),
    setting: (name) =>
      !localOnly.has(name) &&
      on.some((p) => (p.settings?.(name) ?? false) || p.secrets?.[name] !== undefined),
  };
}
