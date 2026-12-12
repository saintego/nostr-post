/**
 * @stufftr/list - web components
 *
 * <str-list-save> saves something to the user's lists; <str-list-view> shows lists;
 * <str-list-input> is the list field's input (`uiPlugin: "list"`). Importing this entry
 * registers the field plugin and adds Save to events made with manifests that have `lists`
 * (<str-post-view>, <str-wiki-view>, the venue view: `@stufftr/plugins/entities`).
 */

import { registerEventAction, registerKindView } from '@stufftr/plugins/entities';
import { pluginRegistry } from '@stufftr/plugins/registry';
import { listFieldPlugin } from './listField';
import { manifestListPresets } from './core';
import { BOOKMARK_SET_KIND, BOOKMARKS_KIND } from './types';
import './web/listInput';
import './web/listSave';
import './web/listView';

pluginRegistry.register({ ...listFieldPlugin, inputTagName: 'str-list-input' });

// Save on events made with manifests that name lists (posts, wiki pages, venues)
registerEventAction({
  tagName: 'str-list-save',
  matches: (manifest) => manifestListPresets(manifest).length > 0,
});

// A post linking a list (`nostr:naddr…`) shows the list
registerKindView({ kinds: [BOOKMARKS_KIND, BOOKMARK_SET_KIND], tagName: 'str-list-view' });

export { StrListInput } from './web/listInput';
export { StrListSave } from './web/listSave';
export { StrListView } from './web/listView';
export { DEFAULT_LIST_MESSAGES, type ListMessages } from './web/listMessages';
