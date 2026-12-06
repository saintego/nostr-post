/** Where an account's conversations and (decrypted) messages are kept on the device */

import type { ChatMessage, Conversation } from './types';

export interface ChatStore {
  conversations: () => Promise<Conversation[]>;
  putConversation: (conversation: Conversation) => Promise<void>;
  messages: (conversation?: string) => Promise<ChatMessage[]>;
  putMessage: (message: ChatMessage) => Promise<void>;
  removeMessage: (conversation: string, id: string) => Promise<void>;
  removeConversation: (id: string) => Promise<void>;
  /** Events read before (gift wraps): the signer isn't asked to decrypt them again */
  isKnown: (id: string) => Promise<boolean>;
  markKnown: (id: string) => Promise<void>;
  clear: () => Promise<void>;
}

/** Messages in memory (tests, or a chat that leaves nothing on the device) */
export function memoryChatStore(): ChatStore {
  const conversations = new Map<string, Conversation>();
  const messages = new Map<string, ChatMessage>();
  const known = new Set<string>();
  return {
    conversations: async () => [...conversations.values()],
    putConversation: async (c) => {
      conversations.set(c.id, c);
    },
    messages: async (id) =>
      [...messages.values()].filter((m) => id === undefined || m.conversation === id),
    putMessage: async (m) => {
      messages.set(`${m.conversation} ${m.id}`, m);
    },
    removeMessage: async (conversation, id) => {
      messages.delete(`${conversation} ${id}`);
    },
    removeConversation: async (id) => {
      conversations.delete(id);
      for (const [key, m] of messages) if (m.conversation === id) messages.delete(key);
    },
    isKnown: async (id) => known.has(id),
    markKnown: async (id) => {
      known.add(id);
    },
    clear: async () => {
      for (const values of [conversations, messages, known]) values.clear();
    },
  };
}
