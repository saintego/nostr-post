/** User-facing text of <nostr-post-install>, with English defaults (apps override any of it) */

export interface InstallMessages {
  /** The button that installs the app (or opens the how-to) */
  install: string;
  /** The how-to's title (iOS: installing is done by hand) */
  iosHeading: string;
  /** The iOS steps */
  iosSteps: string[];
}

export const DEFAULT_INSTALL_MESSAGES: InstallMessages = {
  install: 'Install app',
  iosHeading: 'Install on iPhone or iPad',
  iosSteps: [
    'Open this page in Safari.',
    'Tap Share (the square with an arrow) in the toolbar.',
    'Choose “Add to Home Screen”, then Add.',
    'Open the app from its icon on your home screen.',
  ],
};
