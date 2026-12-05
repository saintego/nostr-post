import { createElement } from 'react';
import '../web/panelElement'; // Register <nostr-chat-panel>
import type { Chat } from '../chat';
import type { ChatFilter } from '../listFilter';
import type { SecurityLevel } from '../types';
import type { ChatMessages } from '../web/chatMessages';
import type { NostrChatPanel as NostrChatPanelElement } from '../web/panelElement';
import { useElement } from './useElement';

export interface NostrChatPanelProps {
  chat?: Chat;
  conversation?: string;
  layout?: 'split' | 'stacked' | 'auto';
  filter?: string | ChatFilter;
  create?: string;
  plugins?: string;
  mode?: 'read' | 'write' | 'read-write';
  minSecurity?: SecurityLevel;
  allowDowngrade?: boolean;
  theme?: string;
  messages?: Partial<ChatMessages>;
  className?: string;
}

export function NostrChatPanel({ className, ...properties }: NostrChatPanelProps) {
  const ref = useElement<NostrChatPanelElement>(properties);
  return createElement('nostr-chat-panel', { ref, class: className });
}
