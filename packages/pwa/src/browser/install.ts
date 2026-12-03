/**
 * Installing the app from the page: the browser's install prompt where there is one (Chrome,
 * Edge, Android), a how-to where it must be done by hand (iOS: Share, then Add to Home Screen),
 * nothing once installed. Import this module early: the browser offers the prompt once, soon
 * after the page loads.
 */

export type InstallState = 'installed' | 'available' | 'manual-ios' | 'unavailable';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let prompt: InstallPromptEvent | undefined;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => {
  for (const listener of listeners) listener();
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event as InstallPromptEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    prompt = undefined;
    changed();
  });
}

/** Running as the installed app (its own window, not a browser tab) */
export const isStandalone = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

const isIos = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function installState(): InstallState {
  if (installed || isStandalone()) return 'installed';
  if (prompt) return 'available';
  return isIos() ? 'manual-ios' : 'unavailable';
}

export function onInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Shows the browser's install prompt; whether the user installed */
export async function promptInstall(): Promise<boolean> {
  const event = prompt;
  if (!event) return false;
  prompt = undefined;
  await event.prompt();
  const { outcome } = await event.userChoice;
  changed();
  return outcome === 'accepted';
}
