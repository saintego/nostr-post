/**
 * @nostr-post/local/web/relay-health - the relay health notice <nostr-post-relay-health>, on
 * its own so apps that don't show it don't load it
 */

export { NostrPostRelayHealth, type RelayHealthOtherDetail } from './relayHealthElement';
export { DEFAULT_RELAY_HEALTH_MESSAGES, type RelayHealthMessages } from './relayHealthMessages';
