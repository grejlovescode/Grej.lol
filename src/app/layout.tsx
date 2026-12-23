import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/lib/env';
import { fontVariables } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'GREJ.LOL: your space, your identity, your internet', template: '%s · GREJ.LOL' },
  description: 'Create a personal website that feels like you. Choose a design, make it yours, and publish your own corner of the internet.',
};
export const viewport: Viewport = { themeColor: '#0a090a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
