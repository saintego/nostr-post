/**
 * User-facing text of <nostr-post-embed>, with English defaults. Apps override any of it through
 * its `messages` property (e.g. translations).
 */

import type { DeployStep } from '@nostr-post/nsite';

export interface EmbedMessages {
  component: string;
  options: string;
  moreAttributes: string;
  moreAttributesHint: string;
  signIn: string;
  offline: string;
  sync: string;
  snippet: string;
  page: string;
  snippetHint: string;
  pageHint: string;
  /** The page's other settings */
  more: string;
  title: string;
  description: string;
  image: string;
  preview: string;
  sourceLabel: string;
  sourceUrl: string;
  openIn: string;
  installable: string;
  reuse: string;
  name: string;
  nameHint: string;
  deploy: string;
  steps: Record<DeployStep, string>;
  deployed: string;
  reused: string;
  testMode: string;
  exists: string;
  replace: string;
  livePreview: string;
}

export const DEFAULT_EMBED_MESSAGES: EmbedMessages = {
  component: 'What to embed',
  options: 'Options',
  moreAttributes: 'Other attributes',
  moreAttributesHint: 'One per line, e.g. limit=5',
  signIn: 'Visitors can sign in (to comment or post)',
  offline: 'Keep what visitors read on their device, for offline',
  sync: 'Visitors can sync drafts between their devices',
  snippet: 'Copy a snippet',
  page: 'Share as a page',
  snippetHint: 'Paste it into any website.',
  pageHint: 'Puts a page online under your Nostr key. Your signer asks you to approve it.',
  more: 'More',
  title: 'Title',
  description: 'Description',
  image: 'Picture (web address)',
  preview: 'Show title and picture where the link is shared',
  sourceLabel: 'Link back: text',
  sourceUrl: 'Link back: web address',
  openIn: 'Send visitors on to (web address)',
  installable: 'Can be installed on a phone',
  reuse: 'Share one page: use it if someone already made it, and let others use yours',
  name: 'Short name',
  nameHint: 'Part of the address: up to 13 letters a–z, numbers or -',
  deploy: 'Put online',
  steps: {
    looking: 'Looking for the same page…',
    uploading: 'Uploading… Approve it in your signer.',
    publishing: 'Publishing… Approve it in your signer.',
  },
  deployed: 'Your page is online:',
  reused: 'Someone already made this page. Share this link:',
  testMode: 'Test mode: nothing was put online. The address would be:',
  exists: 'You already have another page with this short name.',
  replace: 'Replace it',
  livePreview: 'Preview',
};
