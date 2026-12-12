/**
 * @stufftr/article/web
 *
 * Importing this module defines <str-article> (one article by address) and makes it the kind
 * view of 30023 (`@stufftr/plugins/entities`): a post linking an article shows it.
 */

import { registerKindView } from '@stufftr/plugins/entities';
import { ARTICLE_KIND } from './articleManifest';

import './web/article';

registerKindView({ kinds: [ARTICLE_KIND], tagName: 'str-article' });

export { NostrArticle } from './web/article';
