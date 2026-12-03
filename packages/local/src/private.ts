/**
 * @nostr-post/local/private - Events only a group can read: wrapping them, the group's keys, and
 * private spaces to publish to. `/evolu` syncs them between the members.
 */

export {
  currentSecret,
  deriveKey,
  type GenerationKeys,
  type GenerationSecret,
  generationKeys,
  isGenerationSecret,
  type KeyRing,
  mergeRings,
  type SpaceKeyProvider,
} from './private/keys';
export { isProtected } from './private/protected';
export {
  memoryRows,
  type SharedRows,
  type SharedStore,
  type SharedStoreOptions,
  sharedStore,
} from './private/sharedStore';
export {
  addSpace,
  destinationOf,
  makePublic,
  onSpacesChange,
  publishBeside,
  publishToSpace,
  type Space,
  spaceById,
  spaceOf,
  spaces,
} from './private/spaces';
export { unwrapEvent, WRAPPER_KIND, type WrapOptions, wrapEvent } from './private/wrap';
