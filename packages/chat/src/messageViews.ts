/** Views of typed messages: an app's own element for its data, e.g. an offer or a form's answers */

import { typedContent } from './messages';
import type { ChatMessage, Conversation, MessageDraft, Result, SecurityLevel } from './types';

export interface MessageViewContext {
  message: ChatMessage;
  data: unknown;
  conversation: Conversation;
  level: SecurityLevel;
  pubkey: string;
  reply: (draft: MessageDraft) => Promise<Result<ChatMessage>>;
}

/** Makes the element that shows a message, e.g. an `HTMLElement` */
export type MessageView = (context: MessageViewContext) => unknown;

// Module state: views register once when their app or package loads
const views = new Map<string, MessageView>();

/** Shows typed messages of `type` with `view`; returns the function that removes it */
export function registerMessageView(type: string, view: MessageView): () => void {
  views.set(type, view);
  return () => {
    if (views.get(type) === view) views.delete(type);
  };
}

export const messageViewFor = (message: Pick<ChatMessage, 'tags'>): MessageView | undefined =>
  views.get(typedContent(message)?.type ?? '');
