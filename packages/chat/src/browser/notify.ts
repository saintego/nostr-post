/** Notifications while the app is open (a page or an installed app), for every account */

import type { Chat } from '../chat';
import { type ChatNotification, notifyMessages } from '../notifications';
import { nameOf, plainText } from '../people';

export interface ShowNotificationsOptions {
  /** The notification's title; default: the sender, and the account when there are several */
  title?: (notification: ChatNotification) => string;
  /** The text; default the message's. Return '' to keep messages off the lock screen. */
  text?: (notification: ChatNotification) => string;
  icon?: string;
  /** Whether the user is looking at that chat now: no notification then */
  isShown?: (notification: ChatNotification) => boolean;
  onClick?: (notification: ChatNotification) => void;
}

/** Asks for permission; call it from a click, browsers refuse it otherwise */
export const allowNotifications = async (): Promise<boolean> =>
  'Notification' in globalThis && (await Notification.requestPermission()) === 'granted';

export const notificationsAllowed = (): boolean =>
  'Notification' in globalThis && Notification.permission === 'granted';

/** Shows new messages as notifications, when the user allowed them; returns how to stop */
export function showNotifications(
  chats: readonly Chat[],
  options: ShowNotificationsOptions = {}
): () => void {
  const title = ({ pubkey, message }: ChatNotification) =>
    chats.length > 1 ? `${nameOf(message.pubkey)} → ${nameOf(pubkey)}` : nameOf(message.pubkey);
  const show = async (notification: ChatNotification): Promise<void> => {
    if (!notificationsAllowed()) return;
    const { pubkey, conversation, message } = notification;
    const heading = (options.title ?? title)(notification);
    const details = {
      body: (options.text ?? (() => plainText(message.content).slice(0, 200)))(notification),
      tag: `${pubkey}:${conversation.id}`,
      data: { pubkey, conversation: conversation.id },
      ...(options.icon ? { icon: options.icon } : {}),
    };
    try {
      const shown = new Notification(heading, details);
      shown.onclick = () => {
        window.focus();
        options.onClick?.(notification);
        shown.close();
      };
    } catch {
      // Android only shows them through the service worker
      await (await navigator.serviceWorker?.getRegistration())?.showNotification(heading, details);
    }
  };
  return notifyMessages(
    chats,
    (notification) => void show(notification),
    (notification) =>
      document.visibilityState === 'visible' && (options.isShown?.(notification) ?? true)
  );
}
