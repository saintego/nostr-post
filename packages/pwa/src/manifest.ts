/**
 * The web app manifest: what the browser (and a wrapper such as an Android TWA) reads to install
 * the app. Its colors come from the `@nostr-post/ui` tokens, so the installed app's title bar and
 * splash screen match the page, light and dark.
 */

import { resolveTokens, type TokenOverrides } from '@nostr-post/ui';

export interface WebManifestIcon {
  src: string;
  sizes: string;
  type?: string;
  /** `any`, `maskable` or both (`any maskable`) */
  purpose?: string;
}

export interface ShareTargetOptions {
  /** Where the browser posts a share, relative to the scope; default `share-target` */
  action?: string;
  /** File types accepted; default images. `[]`: links and text only */
  accept?: string[];
}

export interface WebManifestOptions {
  name: string;
  shortName?: string;
  description?: string;
  /** The app's identity across updates; default the start URL */
  id?: string;
  /** Default `./` (relative to the manifest, so a site works from any folder) */
  startUrl?: string;
  scope?: string;
  display?: 'standalone' | 'fullscreen' | 'minimal-ui' | 'browser';
  lang?: string;
  categories?: string[];
  icons: WebManifestIcon[];
  /** The app's own token colors (`--np-*`), if it overrides them */
  tokens?: TokenOverrides;
  /** Receive links, text and files shared from other apps (`share_target`) */
  shareTarget?: boolean | ShareTargetOptions;
  /** Other manifest members (shortcuts, screenshots, …), added as they are */
  extra?: Record<string, unknown>;
}

/** Field names of a share in the posted form (the service worker reads them) */
export const SHARE_FIELDS = { title: 'title', text: 'text', url: 'url', files: 'files' } as const;

export const DEFAULT_SHARE_ACTION = 'share-target';

/** The `share_target` member for these options */
export function shareTargetEntry(options: ShareTargetOptions = {}): Record<string, unknown> {
  const accept = options.accept ?? ['image/*'];
  return {
    action: options.action ?? DEFAULT_SHARE_ACTION,
    method: 'POST',
    enctype: 'multipart/form-data',
    params: {
      title: SHARE_FIELDS.title,
      text: SHARE_FIELDS.text,
      url: SHARE_FIELDS.url,
      ...(accept.length > 0 ? { files: [{ name: SHARE_FIELDS.files, accept }] } : {}),
    },
  };
}

/** The app's colors, light and dark, from the tokens */
export function appColors(tokens: TokenOverrides = {}): {
  light: { theme: string; background: string };
  dark: { theme: string; background: string };
} {
  const of = (mode: 'light' | 'dark') => {
    const { color } = resolveTokens(mode, tokens);
    return { theme: color.surface, background: color.surface };
  };
  return { light: of('light'), dark: of('dark') };
}

/**
 * `<meta name="theme-color">` for each color scheme (the manifest has one theme color; these let
 * the browser follow dark mode)
 */
export function themeColorMeta(
  tokens: TokenOverrides = {}
): Array<{ media: string; content: string }> {
  const colors = appColors(tokens);
  return [
    { media: '(prefers-color-scheme: light)', content: colors.light.theme },
    { media: '(prefers-color-scheme: dark)', content: colors.dark.theme },
  ];
}

/** The web app manifest, as JSON-ready data */
export function buildWebManifest(options: WebManifestOptions): Record<string, unknown> {
  const startUrl = options.startUrl ?? './';
  const { light } = appColors(options.tokens);
  const share =
    options.shareTarget === true
      ? shareTargetEntry()
      : options.shareTarget
        ? shareTargetEntry(options.shareTarget)
        : undefined;
  return {
    name: options.name,
    short_name: options.shortName ?? options.name,
    ...(options.description ? { description: options.description } : {}),
    id: options.id ?? startUrl,
    start_url: startUrl,
    scope: options.scope ?? './',
    display: options.display ?? 'standalone',
    ...(options.lang ? { lang: options.lang } : {}),
    ...(options.categories ? { categories: options.categories } : {}),
    theme_color: light.theme,
    background_color: light.background,
    icons: options.icons,
    ...(share ? { share_target: share } : {}),
    ...options.extra,
  };
}
