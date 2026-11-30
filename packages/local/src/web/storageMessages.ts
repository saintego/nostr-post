/**
 * User-facing text of <nostr-post-storage>, with English defaults. Apps override any of it
 * through its `messages` property (e.g. translations).
 */

import type { KeepCategory } from '../keepPlan';

export interface StorageMessages {
  heading: string;
  /** Space used and available */
  used: (usage: string, quota: string) => string;
  unknownUsage: string;
  /** The browser keeps the data */
  persisted: string;
  /** Asks the browser to keep the data */
  persist: string;
  /** Browsers may clear data they weren't asked to keep (Safari after 7 days without use) */
  evictionNote: string;
  categories: Record<KeepCategory, string>;
  outbox: string;
  /** Events and their size */
  amount: (count: number, size: string) => string;
  /** Own events and the outbox are never removed */
  alwaysKept: string;
  free: string;
  /** Confirming "free space" */
  confirmFree: (count: number, size: string) => string;
  remove: string;
  cancel: string;
  freed: (count: number, size: string) => string;
  /** Bytes, readable */
  size: (bytes: number) => string;
}

const size = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
};

export const DEFAULT_STORAGE_MESSAGES: StorageMessages = {
  heading: 'Storage on this device',
  used: (usage, quota) => `${usage} used of ${quota} available`,
  unknownUsage: 'This browser does not say how much space is used.',
  persisted: 'This browser keeps the data.',
  persist: 'Keep data on this device',
  evictionNote:
    'Browsers may clear data they were not asked to keep. Safari clears it after 7 days without use unless the app is installed on the home screen.',
  categories: {
    own: 'Your events',
    followed: 'People you follow',
    conversation: 'Open conversations',
    seen: 'Other events you read',
  },
  outbox: 'Outbox (drafts and posts not sent yet)',
  amount: (count, s) => `${count} · ${s}`,
  alwaysKept: 'Always kept',
  free: 'Free space',
  confirmFree: (count, s) =>
    `Remove ${count} events (${s}) from this device? They are read from relays again when needed.`,
  remove: 'Remove',
  cancel: 'Cancel',
  freed: (count, s) => `Removed ${count} events (${s}).`,
  size,
};
