import type { NextConfig } from 'next';
import sites from './sites.json';

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const dev = process.env.NODE_ENV !== 'production';

/** Public settings that belong to one address, so other copies of this site never use its bot. The host's own settings win. */
const known: Record<string, Record<string, string>> = sites;
const env = Object.fromEntries(Object.entries(known[(process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '')] ?? {}).map(([name, value]) => [name, process.env[name] || value]));

const presence = process.env.NEXT_PUBLIC_PRESENCE_URL || env.NEXT_PUBLIC_PRESENCE_URL ? '' : 'https://api.lanyard.rest';

const csp = [
  "default-src 'self'",
  // Next.js inlines its bootstrap script. Nonces would force every page to be
  // rendered per request, which public sites do not need.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: http: data: blob:",
  "media-src 'self' https: http: blob:",
  `font-src 'self' ${supabase}`,
  // Lanyard: live Discord status, only on pages whose owner turned it on. Our own bot is asked by the server.
  `connect-src 'self' ${presence} ${supabase} ${dev ? 'ws:' : ''}`,
  'frame-src https://open.spotify.com https://w.soundcloud.com https://embed.music.apple.com https://www.youtube-nocookie.com https://player.vimeo.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  env,
  output: 'standalone',
  poweredByHeader: false,
  // nginx allows 4 KB of headers by default, and a renewed login needs most of it. The page itself still preloads its fonts.
  reactMaxHeadersLength: 0,
  allowedDevOrigins: ['127.0.0.1'],
  reactStrictMode: true,
  outputFileTracingRoot: import.meta.dirname,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default config;
