/**
 * What <str-post-relay-health> remembers per user in this browser (localStorage): the last
 * check, dismissed notices (until something else goes missing) and relays the user stopped
 * checking. Missing storage (private mode) just means it asks again.
 */

import { moveLegacyKeys } from '@stufftr/signer';
import type { RelayReport } from '../relayHealth';

interface Prefs {
  lastCheck?: number;
  /** Relay → the missing events' ids when the user dismissed it */
  dismissed: Record<string, string>;
  /** Relays not checked anymore */
  muted: string[];
}

const key = (pubkey: string) => `stufftr:relay-health:${pubkey}`;

export function readPrefs(pubkey: string): Prefs {
  try {
    moveLegacyKeys();
    const saved = JSON.parse(localStorage.getItem(key(pubkey)) ?? '{}') as Partial<Prefs>;
    return { dismissed: {}, muted: [], ...saved };
  } catch {
    return { dismissed: {}, muted: [] };
  }
}

export function savePrefs(pubkey: string, prefs: Prefs): void {
  try {
    localStorage.setItem(key(pubkey), JSON.stringify(prefs));
  } catch {
    // private mode: nothing remembered
  }
}

/** What a relay's notice is about: its missing events */
export const missingKey = (report: RelayReport): string =>
  report.missing
    .map((e) => e.id)
    .sort()
    .join(',');

/** Whether the user dismissed this very notice (the same events missing) */
export const isDismissed = (prefs: Prefs, report: RelayReport): boolean =>
  prefs.dismissed[report.relay] === missingKey(report);
