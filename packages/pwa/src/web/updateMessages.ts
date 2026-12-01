/** User-facing text of <nostr-post-update>, with English defaults (apps override any of it) */

export interface UpdateMessages {
  available: string;
  reload: string;
  later: string;
  applying: string;
}

export const DEFAULT_UPDATE_MESSAGES: UpdateMessages = {
  available: 'A new version of the app is available.',
  reload: 'Reload',
  later: 'Later',
  applying: 'Updating…',
};
