/** User-facing text of <nostr-post-destination> and <nostr-post-private>, with English defaults */

export interface SpacesMessages {
  /** The picker's label and its choice for everyone */
  publishTo: string;
  everyone: string;
  /** The badge, with the space's name when it's known */
  private: (space?: string) => string;
  makePublic: string;
  /** What "Make public" asks before it does it */
  confirm: string;
  cancel: string;
  publishing: string;
  madePublic: string;
}

export const DEFAULT_SPACES_MESSAGES: SpacesMessages = {
  publishTo: 'Publish to',
  everyone: 'Everyone',
  private: (space) => (space ? `Private: ${space}` : 'Private'),
  makePublic: 'Make public',
  confirm:
    "Everyone will be able to read this, and it can't be taken back. Private posts it links to stay private.",
  cancel: 'Cancel',
  publishing: 'Publishing…',
  madePublic: 'Published for everyone.',
};
