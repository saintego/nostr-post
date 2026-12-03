/** The table of private spaces' events, merged into an app's Evolu schema */

import { String as EvoluString, id, NonEmptyTrimmedString100 } from '@evolu/common';

export const spaceSchema = {
  /** A wrapped event (`wrapEvent`) as JSON, and its `d` tag */
  npSpaceEvent: {
    id: id('NpSpaceEvent'),
    wrapperId: NonEmptyTrimmedString100,
    json: EvoluString,
  },
} as const;

export type SpaceSchema = typeof spaceSchema;
