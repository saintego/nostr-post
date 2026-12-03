import { spaceOf } from '@nostr-post/local/private';

export interface SpaceComposer {
  /** The chosen private space's id, '' for everyone */
  space?: string;
  replyToEventId?: string;
}

/** The space a composer publishes to: the chosen one, else a private post's when replying to it */
export const composerSpace = (composer: SpaceComposer): string =>
  composer.space ?? spaceOf(composer.replyToEventId)?.id ?? '';
