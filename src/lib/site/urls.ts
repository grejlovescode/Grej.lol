import { PLATFORMS, type Platform } from './options';

function parse(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function isHttpUrl(value: string): boolean {
  const url = parse(value);
  return !!url && (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname && !/\s/.test(value);
}

export function isLinkUrl(value: string): boolean {
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@?]+$/i.test(value)) return true;
  return isHttpUrl(value);
}

/**
 * Turns what people actually type into a link: "grej", "@grej", "github.com/grej"
 * or a full address. Returns null when it cannot be one.
 */
export function normalizeLink(platform: Platform, input: string): string | null {
  const value = input.trim();
  if (value === '') return '';
  if (platform === 'email') {
    const link = value.toLowerCase().startsWith('mailto:') ? value : `mailto:${value}`;
    return isLinkUrl(link) && link.toLowerCase().startsWith('mailto:') ? link : null;
  }
  if (/^https?:\/\//i.test(value)) return isHttpUrl(value) ? value : null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null; // javascript:, data: and friends
  const { base } = PLATFORMS[platform];
  if (base && /^@?[\w.-]{1,60}$/.test(value) && !/\.(com|gg|tv|net|org|io)$/i.test(value)) return base + value.replace(/^@/, '');
  if (/^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(value)) return isHttpUrl(`https://${value}`) ? `https://${value}` : null;
  return null;
}

export function normalizeUrl(input: string): string | null {
  return normalizeLink('website', input);
}

/** What to show for a link that has no custom label. */
export function linkText(link: { platform: Platform; label: string; url: string }): string {
  if (link.label) return link.label;
  return PLATFORMS[link.platform].name;
}

/** A short readable form: "github.com/grej". */
export function prettyUrl(url: string): string {
  return url.replace(/^mailto:/i, '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

export type Embed = { src: string; ratio: string | null; height: number | null; title: string };

/** Only addresses built here ever reach an iframe. The matching hosts are listed in the CSP. */
export function embedFor(value: string): Embed | null {
  const url = parse(value);
  if (!url || url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\.|^m\./, '');

  if (host === 'open.spotify.com') {
    const m = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/);
    return m ? { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, ratio: null, height: m[1] === 'track' ? 152 : 352, title: 'Spotify player' } : null;
  }
  if (host === 'soundcloud.com' && url.pathname.split('/').filter(Boolean).length >= 1) {
    const target = encodeURIComponent(`https://soundcloud.com${url.pathname}`);
    return { src: `https://w.soundcloud.com/player/?url=${target}&visual=false&show_teaser=false`, ratio: null, height: 166, title: 'SoundCloud player' };
  }
  if (host === 'music.apple.com' && /^\/[a-z]{2}\/(album|playlist|song)\//.test(url.pathname)) {
    const track = url.searchParams.get('i');
    const query = track && /^\d+$/.test(track) ? `?i=${track}` : '';
    return { src: `https://embed.music.apple.com${url.pathname}${query}`, ratio: null, height: query ? 175 : 450, title: 'Apple Music player' };
  }
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
    const id = host === 'youtu.be' ? url.pathname.slice(1) : url.pathname.startsWith('/shorts/') ? url.pathname.split('/')[2] : url.searchParams.get('v');
    return id && /^[\w-]{11}$/.test(id) ? { src: `https://www.youtube-nocookie.com/embed/${id}`, ratio: '16 / 9', height: null, title: 'YouTube video' } : null;
  }
  if (host === 'vimeo.com') {
    const id = url.pathname.match(/^\/(\d+)/)?.[1];
    return id ? { src: `https://player.vimeo.com/video/${id}?dnt=1`, ratio: '16 / 9', height: null, title: 'Vimeo video' } : null;
  }
  return null;
}
