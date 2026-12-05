import { createElement } from 'react';
import '../web/listElement'; // Register <nostr-chat-list>
import type { Chat } from '../chat';
import type { ChatFilter } from '../listFilter';
import type { Conversation } from '../types';
import type { ChatMessages } from '../web/chatMessages';
import type { NostrChatList as NostrChatListElement } from '../web/listElement';
import { useElement } from './useElement';

export interface NostrChatListProps {
  chat?: Chat;
  selected?: string;
  filter?: string | ChatFilter;
  create?: string;
  theme?: string;
  messages?: Partial<ChatMessages>;
  onSelect?: (conversation: Conversation) => void;
  className?: string;
}

export function NostrChatList({ onSelect, className, ...properties }: NostrChatListProps) {
  const ref = useElement<NostrChatListElement>(properties, { 'chat-select': onSelect });
  return createElement('nostr-chat-list', { ref, class: className });
}
