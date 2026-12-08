/**
 * @nostr-post/cdn - chat: private chats, groups and public channels (<nostr-chat>,
 * <nostr-chat-list>, <nostr-chat-panel>), several accounts (<np-account-switcher>). Marmot (MLS)
 * loads with the first chat. As `split/chat.js` it shares its code with the other parts;
 * `nostr-post-chat.js` works alone, or next to `nostr-post.js`.
 */

import '@nostr-post/chat-marmot/register';
import '@nostr-post/chat/web';
import '@nostr-post/ui/web/account-switcher';

export {
  type Chat,
  type ChatTransport,
  chatHistoryPart,
  createChat,
  groupSpace,
  messageActionsFor,
  nameOf,
  notifyMessages,
  openConversation,
  parsePeople,
  pictureOf,
  registerMessageAction,
  registerMessageView,
  textMessage,
  typedContent,
  typedMessage,
} from '@nostr-post/chat';
export {
  accountChat,
  addChatTransport,
  allowNotifications,
  browserChatSigner,
  canSaveChat,
  closeChat,
  forgetChat,
  keepChatInAddress,
  notificationsAllowed,
  pageChat,
  saveChat,
  showNotifications,
  startChatHistory,
} from '@nostr-post/chat/browser';
export { DEFAULT_CHAT_MESSAGES } from '@nostr-post/chat/web';
// Names and pictures of the people chatted with, offline too, with limits under "On this device"
export { startOfflineCache } from '@nostr-post/local/idb';
export {
  createAccounts,
  fetchProfiles,
  followPageSigner,
  pageBackend,
} from '@nostr-post/signer';
export { bunkerBackend, connectBunker } from '@nostr-post/signer/bunker';
export { followColorScheme } from '@nostr-post/ui/web';
