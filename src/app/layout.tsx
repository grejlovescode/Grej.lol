import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/lib/env';
import { fontVariables } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'GREJ.LOL: your space, your identity, your internet', template: '%s · GREJ.LOL' },
  description: 'One link with everything about you on it: your name, your links, your music and your Discord activity, in a 3D space you design.',
  // The picture is opengraph-image.jpg. Without the large card, Discord would show it as a small square.
  openGraph: { type: 'website', siteName: 'GREJ.LOL' },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#0a090a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
