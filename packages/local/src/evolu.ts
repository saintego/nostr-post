/**
 * @nostr-post/local/evolu - Private spaces synced between a group's members through Evolu. Needs
 * `@evolu/common` and `@evolu/web` (optional peer dependencies).
 */

export { openSpaceDatabase } from './evolu/open';
export { evoluRows, type SpaceEvolu } from './evolu/rows';
export { type SpaceSchema, spaceSchema } from './evolu/schema';
