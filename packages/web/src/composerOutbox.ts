/**
 * <nostr-post-composer>'s outbox in the browser: posts' queue and drafts (@nostr-post/posts,
 * `queuePost`, `saveDraftItem`, `draftForComposer`) with the browser outbox (`browserOutbox`),
 * and the outbox's `sign` job for posts signed later.
 */

import { deferredUploadsIn, type OutboxItem } from '@nostr-post/local';
import {
  browserOutbox,
  connectionConditions,
  ensureOutboxRunner,
  registerOutboxJobs,
} from '@nostr-post/local/browser';
import { publishToSpace, spaceById } from '@nostr-post/local/private';
import {
  draftForComposer,
  type OpenedDraft,
  type QueuePostResult,
  queuePost,
  type SaveDraftOptions,
  saveDraftItem,
  signedInPubkey,
  signQueuedPost,
} from '@nostr-post/posts';
import { html, nothing } from 'lit';
import { type ComposerMessages, DEFAULT_COMPOSER_MESSAGES } from './composerMessages';
import { composerSpace, type SpaceComposer } from './composerSpace';
import { ensurePluginsForManifest } from './pluginAutoLoad';
import type { MenuComposer } from './postMenu';
import './postMenu';

type QueueArgs = Parameters<typeof queuePost> extends [unknown, ...infer Rest] ? Rest : never;

/**
 * Publishes to the private space of the composer, if any; else publishes, or queues the post in
 * the browser outbox and runs it (on wifi: at once)
 */
export async function publishOrQueue(
  composer: SpaceComposer,
  ...args: QueueArgs
): Promise<QueuePostResult> {
  const space = composerSpace(composer);
  if (space) {
    const [formData, , publish, { sendAt } = {}] = args;
    if (sendAt !== undefined || deferredUploadsIn(formData).length > 0) {
      throw new Error(DEFAULT_COMPOSER_MESSAGES.notLaterInSpace);
    }
    return { published: await publishToSpace(spaceById(space), publish) };
  }
  const box = browserOutbox();
  const result = await queuePost(box, ...args);
  if (result.queued) {
    void box.run(result.queued.id, connectionConditions());
    ensureOutboxRunner();
  }
  return result;
}

/** Saves the form as a draft in the browser outbox */
export const saveDraft = (options: SaveDraftOptions): Promise<OutboxItem> =>
  saveDraftItem(browserOutbox(), options);

/** A composer's draft: saved under the signed-in user, or undefined when no one is */
export async function saveComposerDraft(
  composer: Omit<SaveDraftOptions, 'pubkey' | 'manifest'> & {
    pubkey?: string;
    autoPublish?: boolean;
    manifest: SaveDraftOptions['manifest'];
  }
): Promise<OutboxItem | undefined> {
  const pubkey = await signedInPubkey(composer.pubkey, composer.autoPublish ?? false);
  if (!pubkey) return undefined;
  const { manifest, formData, dTag, draftId } = composer;
  return saveDraft({ pubkey, manifest, formData, dTag, draftId });
}

/** A draft of the browser outbox for a composer (`manifest`/`manifestRef`, `prefill`, `draftId`) */
export const openDraft = (item: OutboxItem): Promise<OpenedDraft> =>
  draftForComposer(browserOutbox(), item);

/** Opens a draft in the composer whose menu it was chosen in */
const editHere = async (composer: MenuComposer, item: OutboxItem): Promise<void> => {
  const { missingFiles: _, ...draft } = await openDraft(item);
  Object.assign(composer, { manifest: undefined, manifestRef: undefined, dTag: undefined }, draft);
};

/** The composer's "⋯" menu, as posts have: its queue and the rest on this device, Embed / Share */
export const renderComposerMenu = (composer: MenuComposer & { hideMenu: boolean }) =>
  composer.hideMenu
    ? nothing
    : html`<nostr-post-menu
        exportparts="button, menu, dialog, header"
        .composer=${composer}
        @outbox-edit=${(e: CustomEvent<OutboxItem>) => {
          e.stopPropagation();
          void editHere(composer, e.detail);
        }}
      ></nostr-post-menu>`;

/** Removes a draft, once published */
export const removeDraft = (id: string): Promise<void> => browserOutbox().remove(id);

/** What the composer says about a queued post: its time, or that its photos upload later */
export const queuedMessage = (item: OutboxItem, m: ComposerMessages): string =>
  item.sendAt !== undefined ? m.scheduled(new Date(item.sendAt * 1000)) : m.queued;

registerOutboxJobs({
  sign: (item) =>
    signQueuedPost(item, {
      ensurePlugins: async (manifest) => {
        await ensurePluginsForManifest(manifest);
      },
      messages: DEFAULT_COMPOSER_MESSAGES,
    }),
});
