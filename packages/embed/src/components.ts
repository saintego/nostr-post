/** What can be embedded: each component's element and the CDN modules (`split/*.js`) it needs */

import { isAddressableKind } from '@nostr-post/core/comments';

export type EmbedModule = 'base' | 'wiki' | 'calendar' | 'article' | 'list' | 'chat';

export interface EmbedComponent {
  id: string;
  label: string;
  tagName: string;
  /** Besides `base` */
  module?: EmbedModule;
}

export const EMBED_COMPONENTS: readonly EmbedComponent[] = [
  { id: 'feed', label: 'List of posts', tagName: 'nostr-post-feed' },
  { id: 'item', label: 'One post, venue or review', tagName: 'nostr-post-address' },
  { id: 'composer', label: 'Form to write a post or review', tagName: 'nostr-post-composer' },
  { id: 'agenda', label: 'List of events', tagName: 'nostr-calendar-agenda', module: 'calendar' },
  { id: 'event', label: 'One event', tagName: 'nostr-calendar-event', module: 'calendar' },
  { id: 'article', label: 'Article', tagName: 'nostr-article', module: 'article' },
  { id: 'wiki', label: 'Wiki page', tagName: 'nostr-wiki-view', module: 'wiki' },
  { id: 'list', label: 'Bookmark list', tagName: 'np-list-view', module: 'list' },
  { id: 'chat', label: 'Chat', tagName: 'nostr-chat', module: 'chat' },
];

export const embedComponent = (id: string): EmbedComponent | undefined =>
  EMBED_COMPONENTS.find((c) => c.id === id);

/** The component that shows one event of a kind */
const ITEM_BY_KIND: Readonly<Record<number, string>> = {
  10003: 'list',
  30003: 'list',
  30023: 'article',
  30818: 'wiki',
  31922: 'event',
  31923: 'event',
};

export interface EmbeddableEvent {
  id: string;
  kind: number;
  pubkey: string;
  tags: readonly (readonly string[])[];
}

/** The component and attributes that show this event, the same for everyone who embeds it */
export function embedForEvent(event: EmbeddableEvent): {
  component: string;
  attributes: Record<string, string>;
} {
  const component = ITEM_BY_KIND[event.kind];
  if (component || isAddressableKind(event.kind)) {
    const d = event.tags.find((t) => t[0] === 'd')?.[1] ?? '';
    const address = `${event.kind}:${event.pubkey}:${d}`;
    return { component: component ?? 'item', attributes: { address } };
  }
  return {
    component: 'feed',
    attributes: { ids: JSON.stringify([event.id]), kinds: JSON.stringify([event.kind]) },
  };
}
