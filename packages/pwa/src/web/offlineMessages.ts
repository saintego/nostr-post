/** User-facing text of <nostr-post-offline>, with English defaults (apps override any of it) */

export interface OfflineMessages {
  /** Offline; `waiting`: the user's posts in the outbox that go out when back online */
  offline: (waiting: number) => string;
}

export const DEFAULT_OFFLINE_MESSAGES: OfflineMessages = {
  offline: (waiting) =>
    waiting === 0
      ? 'You’re offline. What you post now is kept and goes out when you’re back online.'
      : `You’re offline. ${waiting === 1 ? '1 post goes' : `${waiting} posts go`} out when you’re back online.`,
};
