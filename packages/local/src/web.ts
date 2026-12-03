/**
 * @nostr-post/local/web - The outbox's element: the queue <nostr-post-outbox>. The relay health notice and the storage manager are
 * `/web/relay-health` and `/web/storage`; the outbox without UI is `/browser`.
 */

export { DEFAULT_LOCAL_MESSAGES, type LocalMessages } from './web/localMessages';
export { NostrPostOutbox } from './web/outboxElement';
export { DEFAULT_OUTBOX_MESSAGES, type OutboxMessages } from './web/outboxMessages';
