/**
 * User-facing text of <nostr-post-local> and <nostr-post-local-button>, with English defaults.
 * Apps override any of it through their `messages` property (e.g. translations).
 */
export interface LocalMessages {
  /** The popup's title, and the menu item that opens it */
  heading: string;
  /** The button next to Submit; `count`: posts and drafts waiting on this device */
  queue: (count: number) => string;
  close: string;
}

export const DEFAULT_LOCAL_MESSAGES: LocalMessages = {
  heading: 'On this device',
  queue: (count) => (count > 0 ? `Queue (${count})` : 'Queue'),
  close: 'Close',
};
