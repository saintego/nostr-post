import type { NostrPostManifest } from '@nostr-post/core/types';
import { html, nothing } from 'lit';
import { renderComposerMenu } from './composerOutbox';

/** The post type's name and description, with the composer's "⋯" menu in the corner */
export const renderComposerHeader = (
  metadata: NostrPostManifest['metadata'],
  composer: Parameters<typeof renderComposerMenu>[0]
) => {
  const { name, description } = metadata ?? {};
  if (!name && !description && composer.hideMenu) return '';
  return html`
    <div class="composer-header" part="header">
      <div>
        ${name ? html`<h2 class="np-title" part="title">${name}</h2>` : nothing}
        ${description ? html`<p class="np-hint">${description}</p>` : nothing}
      </div>
      ${renderComposerMenu(composer)}
    </div>
  `;
};
