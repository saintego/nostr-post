/**
 * @nostr-post/cdn - base: the components and logic every page needs
 *
 * <nostr-post-composer>, <nostr-post-view>, <nostr-post-feed>, <nostr-post-sections>, the outbox
 * and the design system, for kind-1 notes and NIP-78 manifest posts. Field plugins load when a
 * manifest uses one (their own files in the split build). Re-exports core, signer, posts, web,
 * ui and outbox for programmatic use.
 */

import '@nostr-post/web';
import '@nostr-post/embed/web';
import '@nostr-post/local/web';
import '@nostr-post/local/web/relay-health';
import '@nostr-post/local/web/storage';
// Shared components pages use directly: a button opening its content in a dialog, a ⋯ menu
import '@nostr-post/ui/web/dialog-button';
import '@nostr-post/ui/web/menu-button';

export { coordinateEvents, validateFormData } from '@nostr-post/core/coordinator';
export {
  fieldOptionLabel,
  groupFieldOptions,
  matchFieldOption,
} from '@nostr-post/core/enumOptions';
export { findJsonObject, PUBLISH_FORMAT_KEY } from '@nostr-post/core/formJson';
// Core manifest & coordination
export {
  fieldDescription,
  fieldLabel,
  findFieldById,
  getFieldsByKind,
  getRequiredFields,
  getUsedKinds,
  validateManifest,
} from '@nostr-post/core/manifest';
// NIP-19 addresses (`kind:pubkey:d-tag` ↔ `naddr1…`), e.g. for links to an event; LNURLs (LUD-01)
export {
  decodeLnurl,
  decodeNaddr,
  decodeProfile,
  encodeLnurl,
  encodeNaddr,
  encodeNevent,
  encodeNpub,
} from '@nostr-post/core/nip19';
// Where an event comes from (NIP-48 proxy tags): imported and bridged events
export {
  PROXY_PROTOCOLS,
  type ProxyProtocol,
  type ProxySource,
  proxyOf,
  proxyTag,
  siteOf,
  sourceUrl,
} from '@nostr-post/core/proxy';
export { type PostSection, STANDARD_KIND1_POST_MANIFEST } from '@nostr-post/core/types';
// A component as a snippet or a page to put online (<nostr-post-embed>, "Embed / Share")
export { buildEmbed, buildPage, EMBED_COMPONENTS, embedForEvent } from '@nostr-post/embed';
export { loadEmbed } from '@nostr-post/embed/web';
// Event stores and posts published later: drafts, timed posts, upload later (@nostr-post/local)
export {
  applyBudget,
  budgetFromQuota,
  CANCELLED,
  cacheStore,
  captureEvents,
  combineStorage,
  createOutbox,
  draftItem,
  type EventStore,
  type HealthReport,
  healthCheckDue,
  INTERRUPTED_AFTER_SECONDS,
  isInterrupted,
  isLate,
  itemActions,
  type KeepPlan,
  memoryStorage,
  memoryStore,
  nextStep,
  type Outbox,
  type OutboxAction,
  type OutboxChange,
  type OutboxDraft,
  type OutboxFileStore,
  type OutboxItem,
  type OutboxItemStore,
  type OutboxJobs,
  type OutboxState,
  type OutboxStorage,
  type OutboxUpload,
  pendingBytes,
  planReupload,
  precacheOwnEvents,
  publishTo,
  type RunConditions,
  readThrough,
  relayStore,
  reupload,
  runRelayHealth,
  type StorageBudget,
  type StoreCapabilities,
  signedItem,
  waitingFor,
  withState,
} from '@nostr-post/local';
export {
  browserOutbox,
  connectionConditions,
  ensureOutboxRunner,
  indexedDbStorage,
  localStorageSettings,
  registerOutboxJobs,
  requestPersistentStorage,
  setBrowserOutboxItems,
  startOutboxRunner,
} from '@nostr-post/local/browser';
// The offline cache in IndexedDB: every read goes through it once started
export {
  indexedDbCache,
  type OfflineCache,
  type OfflineCacheOptions,
  startOfflineCache,
} from '@nostr-post/local/idb';
// Private spaces: places to publish to that only a group reads
export {
  addSpace,
  makePublic,
  publishToSpace,
  type Space,
  spaceOf,
  spaces,
} from '@nostr-post/local/private';
export { DEFAULT_OUTBOX_MESSAGES, type OutboxMessages } from '@nostr-post/local/web';
export { deploySite } from '@nostr-post/nsite';
// Background work (uploads, relay sends) shown by <np-activity> in a corner of the page
export {
  type Activity,
  type ActivityHandle,
  type ActivityOptions,
  dismissActivity,
  getActivities,
  publishBlockers,
  startActivity,
  subscribeActivities,
  waitForPublishBlockers,
} from '@nostr-post/plugins/activity';
// How a page section shows (`view`): register your own element under a name
export {
  registerEventMenuItem,
  registerSectionView,
  type SectionView,
  sectionViewFor,
} from '@nostr-post/plugins/entities';
// A manifest's form data as JSON (e.g. an AI's structured output); the plugins' versions
export { formJsonSchema, parseFormJson } from '@nostr-post/plugins/formJson';
// Plugin registry
export { pluginRegistry } from '@nostr-post/plugins/registry';
// Asking the app to sign the user in (uploads, publishing)
export { onSignInNeeded, requestSignIn, type SignInReason } from '@nostr-post/plugins/signIn';
// Publishing and reading posts without the components (@nostr-post/posts)
// Post presets (#427): a manifest, values and settings the user picks; kept as settings (on the
// device, or synced with split/sync.js and presetSyncPart)
export {
  // "Add" linking the pages the page or event links (`add.also`)
  alsoLinkOptions,
  alsoLinkTags,
  appliedUpdates,
  buildFeedFilters,
  buildReactionEvent,
  buildReply,
  buildReplyTarget,
  buildThreads,
  DEFAULT_PUBLISH_MESSAGES,
  draftForComposer,
  draftTitle,
  duplicatePreset,
  eventTitle,
  extractPrefillFromEvent,
  type FeedThread,
  fetchFeedEvents,
  fetchReferences,
  // A page's sections (`sections` of a manifest): which posts, matched and counted
  fetchSection,
  formatPrefillAsUpdateComment,
  getDefaultRelays,
  getUserRelays,
  interactionFilters,
  loadAlsoLinks,
  matchesSection,
  type NostrPostSubmitDetail,
  newPreset,
  type PostPreset,
  type PresetStore,
  type PublishMessages,
  postSnippet,
  presetFormData,
  presetFromForm,
  presetSyncPart,
  publishReaction,
  publishWithHooks,
  queuePost,
  type RawEventData,
  type ReplyTarget,
  rawEventData,
  referenceFilters,
  type SectionTarget,
  saveDraftItem,
  sectionFilters,
  sectionStats,
  sectionTarget,
  // The publish format chosen by the files picked (a format's `select`)
  selectedFormatFor,
  settingsPresetStore,
  sharedFormData,
  signAndPublishBundle,
  signQueuedPost,
  validateAndCoordinate,
  validatePreset,
  withTags,
} from '@nostr-post/posts';
// Signing & relay utilities
export {
  addReadSource,
  cachedEvents,
  clearDryRunEntries,
  clearEventCache,
  clearManifestCache,
  DRY_RUN_CHANGE_EVENT,
  type DryRunChangeDetail,
  type DryRunEntry,
  type DryRunPublishResult,
  dryRunBundle,
  dryRunEvents,
  type EventManifest,
  fetchBlossomServers,
  fetchEvents,
  fetchEventsFromRelay,
  fetchManifestByATag,
  fetchManifestForEvent,
  fetchManifestsByATags,
  fetchProfile,
  fetchProfiles,
  fetchUserRelays,
  getCachedManifest,
  getCachedProfile,
  getDryRunEntries,
  getPublicKey,
  getPublishRelays,
  getRelaysPending,
  hasNostrSigner,
  INDEXER_RELAYS,
  isDryRun,
  isSignerTimeout,
  KNOWN_PUBKEY_EVENT,
  knownPublicKey,
  type ManifestSource,
  type NostrProfile,
  newerOnRelays,
  onKnownPublicKeyChange,
  type ProfileOptions,
  PUBKEY_TIMEOUT_MS,
  publishDryRunEntries,
  publishSignedEvents,
  publishToRelay,
  publishToRelays,
  RELAYS_PENDING_EVENT,
  type ReadSource,
  type RelaysPendingDetail,
  relaysSeenOn,
  removeDryRunEntries,
  SIGNING_EVENT,
  type SignedEntry,
  type SignedPublishResult,
  type SigningDetail,
  setDryRun,
  setKnownPublicKey,
  setPublishCapture,
  signAndPublish,
  signEvent,
  sourcesFoundIn,
} from '@nostr-post/signer';
// Design system (@nostr-post/ui): tokens, primitives and style overrides
export {
  clearStyles,
  iconSvg,
  NP_ICON_VIEW_BOX,
  npClass,
  npIcons,
  npPart,
  primitivesCss,
  registerStyles,
  resolveTokens,
  tokensCss,
  uiCss,
  unstyled,
} from '@nostr-post/ui';
export { installTokens } from '@nostr-post/ui/web';
// Publishing a submitted post yourself (composer without auto-publish): plugin hooks
// Composer text (submit button, steps, errors) for overriding via its `messages` property
// Drafts and queued posts in the browser outbox (the composer's `drafts`, `schedule`,
// `upload-later`)
// Publishing a test-mode post for real (<nostr-dry-run-publish>, the "⋯" menu's item)
// Files into a composer's media field from outside it (shared from another app, a page's drop zone)
export {
  type ActivityMessages,
  addFilesToComposer,
  applyPreset,
  COMPOSER_OPTION_LABELS,
  type ComposerMessages,
  type ComposerOutboxDefaults,
  composerDefaults,
  composerOptionsFromForm,
  composerOptionsManifest,
  composerOptionsToForm,
  DEFAULT_ACTIVITY_MESSAGES,
  DEFAULT_COMPOSER_MESSAGES,
  DEFAULT_DRY_RUN_PUBLISH_MESSAGES,
  DEFAULT_EDIT_MESSAGES,
  DEFAULT_FEED_MESSAGES,
  DEFAULT_SUGGESTION_MESSAGES,
  type DryRunPublishMessages,
  type EditMessages,
  type FeedMessages,
  openDraft,
  publishOrQueue,
  removeDraft,
  runAfterPublish,
  runBeforePublish,
  runPublishHooks,
  type SuggestionMessages,
  saveDraft,
  setActivityMessages,
  setComposerDefaults,
} from '@nostr-post/web';
