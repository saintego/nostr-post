import type { Metadata } from 'next';
import { SignerScript } from '../components/SignerScript';
import '@nostr-post/ui/ui.css';
import './creator.css';

export const metadata: Metadata = {
  title: 'Manifest Creator - nostr-post',
  description: 'Visual tool for creating and testing Nostr post manifests',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SignerScript />
        {children}
      </body>
    </html>
  );
}
