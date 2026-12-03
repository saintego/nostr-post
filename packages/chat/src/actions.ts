/**
 * Message actions: what an app can do with a message, without the chat knowing what it is (a
 * form, a flow step, another app). Outputs come back as messages through `reply`.
 */

import { typedContent } from './messages';
import { isAtLeast } from './security';
import type { ChatMessage, Conversation, MessageDraft, Result, SecurityLevel } from './types';

export interface MessageActionContext {
  message: ChatMessage;
  conversation: Conversation;
  level: SecurityLevel;
  /** The account's pubkey */
  pubkey: string;
  /** Sends a message into the chat, e.g. the action's result as a typed message */
  reply: (draft: MessageDraft) => Promise<Result<ChatMessage>>;
}

export interface MessageAction {
  /** A later action with the same id replaces it */
  id: string;
  label: string;
  /** Messages it applies to: a kind, a typed message's type, or a manifest's address */
  kinds?: readonly number[];
  types?: readonly string[];
  manifests?: readonly string[];
  /** The least secure chat it runs in; in others it isn't offered */
  minSecurity?: SecurityLevel;
  /**
   * Runs it. An element it returns is shown in a dialog inside the chat until the element fires
   * `close`.
   */
  run: (context: MessageActionContext) => unknown;
}

// Module state: actions register once when their app or package loads
const actions: MessageAction[] = [];

/** Adds an action to messages; returns the function that removes it */
export function registerMessageAction(action: MessageAction): () => void {
  const at = actions.findIndex((a) => a.id === action.id);
  if (at >= 0) actions[at] = action;
  else actions.push(action);
  return () => {
    const index = actions.indexOf(action);
    if (index >= 0) actions.splice(index, 1);
  };
}

/** The actions for a message in a chat of this security level */
export function messageActionsFor(
  message: Pick<ChatMessage, 'kind' | 'tags'>,
  level: SecurityLevel
): MessageAction[] {
  const typed = typedContent(message);
  const matches = (a: MessageAction): boolean => {
    if (!a.kinds && !a.types && !a.manifests) return true;
    return (
      !!a.kinds?.includes(message.kind) ||
      (!!typed && !!a.types?.includes(typed.type)) ||
      (!!typed?.manifest && !!a.manifests?.includes(typed.manifest))
    );
  };
  return actions.filter((a) => isAtLeast(level, a.minSecurity ?? 'public') && matches(a));
}
