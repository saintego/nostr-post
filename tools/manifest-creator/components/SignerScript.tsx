'use client';

/**
 * nostr-shard-signer sign-in, loaded after hydration (it injects its widget into the DOM).
 * Without a client ID: Nostr-only sign-in (extension, NIP-46 bunker). Set
 * NEXT_PUBLIC_WEB3AUTH_CLIENT_ID to add Google/Apple/X:
 * https://saintego.github.io/nostr-shard-signer/portal/
 */

import { setSignerColorScheme } from '@nostr-post/ui/web';
import Script from 'next/script';
import { storedColorScheme } from './ColorSchemeSwitch';

export function SignerScript() {
  return (
    <Script
      src="https://saintego.github.io/nostr-shard-signer/nostr-bridge.js"
      // The signer asks these together with its first question
      data-permissions="posting,lists,uploads"
      data-client-id={process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID ?? ''}
      strategy="afterInteractive"
      // The remembered theme: the switch applied it before this script was there
      onReady={() => setSignerColorScheme(storedColorScheme())}
    />
  );
}
