import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getPublicSite } from '@/lib/data/public';
import { siteHost } from '@/lib/env';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'A personal site on GREJ.LOL';
export const revalidate = 300;

/** Name, status and address in the site's own colours. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const found = await getPublicSite(username);
  const font = await readFile(join(process.cwd(), 'src/assets/og-font.woff'));
  const colors = found?.site.theme.colors ?? { background: '#0a090a', text: '#f3eff1', muted: '#aba1a6', accent: '#ffb7ca' };
  const name = found ? found.site.profile.displayName || found.username : 'GREJ.LOL';
  const fontSize = Math.max(56, Math.min(168, 1900 / Math.max(name.length, 8)));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: colors.background, color: colors.text, fontFamily: 'Og' }}>
        <div style={{ display: 'flex', fontSize: 34, color: colors.muted }}>{found?.site.profile.status ?? ''}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize, lineHeight: 1.02, letterSpacing: '-0.04em' }}>{name}</div>
          <div style={{ display: 'flex', alignItems: 'center', marginTop: 40, fontSize: 34 }}>
            <div style={{ width: 56, height: 8, background: colors.accent, marginRight: 24 }} />
            {found ? `${siteHost}/${found.username}` : siteHost}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Og', data: font, weight: 600, style: 'normal' }] },
  );
}
