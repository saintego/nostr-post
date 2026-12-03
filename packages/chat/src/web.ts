/**
 * @nostr-post/chat/web - The chat's elements: <nostr-chat> (one conversation),
 * <nostr-chat-list> and <nostr-chat-panel> (both together)
 */

export type { ChatConfig } from './web/chatConfig';
export { NostrChat } from './web/chatElement';
export { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './web/chatMessages';
export { NostrChatList } from './web/listElement';
export { NostrChatPanel } from './web/panelElement';
