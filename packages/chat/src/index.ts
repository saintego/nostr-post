/**
 * @nostr-post/chat - Private chats, groups and public channels on Nostr. The main entry has no UI.
 */

export {
  type MessageAction,
  type MessageActionContext,
  messageActionsFor,
  registerMessageAction,
} from './actions';
export {
  type Chat,
  type ChatListener,
  type ChatOptions,
  type ConversationSummary,
  createChat,
  sortSummaries,
} from './chat';
export {
  GIFT_WRAP_KIND,
  giftWrap,
  isWrapFor,
  SEAL_KIND,
  type UnwrapError,
  unwrapGift,
} from './giftWrap';
export type { InboxOptions } from './inbox';
export {
  deletion,
  edit,
  FILE_KIND,
  mentionedNpubs,
  reaction,
  repliedTo,
  reshare,
  type TextOptions,
  textMessage,
  type TypedContent,
  typedContent,
  typedMessage,
} from './messages';
export { type ChatNotification, notifyMessages, type PushDriver } from './notifications';
export { followRelays, INBOX_RELAYS_KIND, inboxRelays, sendTo } from './relays';
export { makeRumor, parseRumor } from './rumor';
export {
  chooseTransport,
  isAtLeast,
  type SecurityPolicy,
  type TransportChoice,
  type TransportOption,
  upgradeFor,
} from './security';
export {
  CHAT_PREFIX,
  type ChatSettings,
  chatSettings,
  chatSyncPart,
  defaultTransport,
  setDefaultTransport,
  updateChatSettings,
} from './settings';
export { type ChatStore, memoryChatStore } from './store';
export { byDay, type ReactionCount, type TimelineEntry, timeline } from './timeline';
export { nip17Transport } from './transports/nip17';
export { type Nip28Options, nip28Transport } from './transports/nip28';
export { nip29Transport, parseGroup } from './transports/nip29';
export type {
  Attachment,
  ChatFile,
  ChatMessage,
  ChatSigner,
  ChatTransport,
  Conversation,
  EventTemplate,
  FileProtection,
  Inbox,
  MessageDraft,
  MessageState,
  NewConversation,
  PreparedFile,
  Result,
  Rumor,
  SecurityLevel,
  TransportCapabilities,
  TransportContext,
  TransportEvents,
  TransportId,
  TransportSession,
} from './types';
