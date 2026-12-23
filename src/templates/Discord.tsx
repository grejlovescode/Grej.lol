'use client';

import { useContext, useEffect, useState } from 'react';
import { z } from 'zod';
import { discordInvite, ownBot, presencePath } from '@/lib/env';
import { StillContext } from './shared';

const text = z.string().nullish();
const span = z.object({ start: z.number().nullish(), end: z.number().nullish() }).nullish();
const answer = z.object({
  data: z.object({
    discord_status: z.enum(['online', 'idle', 'dnd', 'offline']),
    discord_user: z.object({ id: z.string().regex(/^\d+$/).optional(), username: z.string(), global_name: text, avatar: z.string().regex(/^\w+$/).nullish() }),
    activities: z.array(z.object({
      type: z.number(), name: z.string(), state: text, details: text, application_id: text, timestamps: span,
      assets: z.object({ large_image: text, large_text: text, small_image: text, small_text: text }).nullish(),
    })).default([]),
    spotify: z.object({ song: z.string(), artist: z.string(), album: text, album_art_url: text, track_id: text, timestamps: span }).nullish(),
  }),
});
type Presence = z.infer<typeof answer>['data'];
type Activity = Presence['activities'][number];
const WORDS = { online: 'Online', idle: 'Away', dnd: 'Do not disturb', offline: 'Offline' };
const VERBS: Record<number, string> = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' };

/** What someone is doing, whichever way Discord reports it. */
type Now = { verb: string; title: string; lines: string[]; image: string; small: string; hint: string; start?: number | null; end?: number | null };

/** Discord names pictures in three different ways. Anything else is left out. */
export function artwork(app: string | null | undefined, name: string | null | undefined): string {
  if (!name) return '';
  if (name.startsWith('mp:')) return /^mp:[\w./%-]+$/.test(name) ? `https://media.discordapp.net/${name.slice(3)}` : '';
  if (name.startsWith('spotify:')) return /^spotify:\w+$/.test(name) ? `https://i.scdn.co/image/${name.slice(8)}` : '';
  return /^\d+$/.test(name) && /^\d+$/.test(app ?? '') ? `https://cdn.discordapp.com/app-assets/${app}/${name}.png` : '';
}

const fromActivity = (a: Activity): Now => ({
  verb: VERBS[a.type] ?? 'Playing', title: a.name, lines: [a.details, a.state].filter((l): l is string => !!l),
  image: artwork(a.application_id, a.assets?.large_image), small: artwork(a.application_id, a.assets?.small_image), hint: a.assets?.large_text ?? '', ...a.timestamps,
});

function happening(p: Presence): Now[] {
  const others = p.activities.filter((a) => a.type !== 4 && !(p.spotify && a.type === 2 && a.name === 'Spotify')).map(fromActivity);
  if (!p.spotify) return others;
  const { song, artist, album, album_art_url: art, timestamps } = p.spotify;
  return [...others, { verb: 'Listening to', title: song, lines: [`by ${artist.replaceAll(';', ',')}`], image: art?.startsWith('https://i.scdn.co/') ? art : '', small: '', hint: album ?? '', ...timestamps }];
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
};

/** A bar when the end is known, a running clock when only the start is. */
function Time({ start, end }: Pick<Now, 'start' | 'end'>) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!start) return null;
  if (!end || end <= start) return <span className="c-elapsed">{clock(now - start)} elapsed</span>;
  const at = Math.min(now, end) - start;
  return <span className="c-bar"><time>{clock(at)}</time><i style={{ '--at': Math.max(0, at / (end - start)) } as React.CSSProperties} /><time>{clock(end - start)}</time></span>;
}

const hide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.hidden = true; };

/**
 * Live Discord status, from our own bot or from lanyard.rest, a free public service. Either
 * only knows people who joined its Discord server. If it does not answer, visitors see nothing at all.
 */
export function DiscordStatus({ id, full, editing }: { id: string; full: boolean; editing: boolean }) {
  const still = useContext(StillContext);
  const [found, setFound] = useState<{ id: string; presence: Presence | null }>();
  useEffect(() => {
    if (still) return;
    const stop = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      const presence = await fetch(`${presencePath}/${id}`, { signal: stop.signal })
        .then(async (r) => answer.safeParse(await r.json()).data?.data ?? null).catch(() => null);
      if (!stop.signal.aborted) setFound({ id, presence });
    };
    void load();
    const timer = setInterval(load, 15_000);
    return () => { stop.abort(); clearInterval(timer); };
  }, [id, still]);

  if (found?.id !== id) return null;
  const { presence: p } = found;
  if (!p) return editing ? <p className="s-hint">Discord status is not available. {ownBot ? 'Press Show my activity under Discord, or join' : 'Join'} {discordInvite.replace('https://', '')} {ownBot ? 'and type /share.' : 'first, then reload.'}</p> : null;
  const now = happening(p);
  const user = p.discord_user;
  const said = p.activities.find((a) => a.type === 4)?.state;
  const first = now[0];
  const line = full ? said || WORDS[p.discord_status] : first ? `${first.verb} ${first.title}` : said || WORDS[p.discord_status];
  return (
    <div className="c-discord" data-status={p.discord_status} data-full={full || undefined}>
      <div className="c-dc-who">
        {full && user.id && user.avatar
          ? <span className="c-dc-face"><img src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=80`} alt="" onError={hide} /><i role="img" aria-label={WORDS[p.discord_status]} /></span>
          : <i aria-hidden="true" />}
        <p><b>{user.global_name || user.username}</b><span>{line}</span></p>
      </div>
      {full && now.slice(0, 2).map((n) => (
        <div key={`${n.verb}${n.title}`} className="c-rpc" data-rpc>
          {n.image && <span className="c-rpc-art"><img src={n.image} alt={n.hint} title={n.hint || undefined} onError={hide} />{n.small && <img src={n.small} alt="" onError={hide} />}</span>}
          <p><span>{n.verb}</span><b>{n.title}</b>{n.lines.slice(0, 2).map((l, i) => <span key={i}>{l}</span>)}<Time start={n.start} end={n.end} /></p>
        </div>
      ))}
    </div>
  );
}
