'use client';

import { useContext, useEffect, useState } from 'react';
import { z } from 'zod';
import { StillContext } from './shared';

const answer = z.object({
  data: z.object({
    discord_status: z.enum(['online', 'idle', 'dnd', 'offline']),
    discord_user: z.object({ username: z.string(), global_name: z.string().nullish() }),
    activities: z.array(z.object({ type: z.number(), name: z.string(), state: z.string().nullish(), details: z.string().nullish() })).default([]),
    spotify: z.object({ song: z.string(), artist: z.string() }).nullish(),
  }),
});
type Presence = z.infer<typeof answer>['data'];
const WORDS = { online: 'Online', idle: 'Away', dnd: 'Do not disturb', offline: 'Offline' };

function doing(p: Presence): string {
  if (p.spotify) return `Listening to ${p.spotify.song} by ${p.spotify.artist}`;
  const game = p.activities.find((a) => a.type !== 4 && a.type !== 2);
  if (game) return `${['Playing', 'Streaming', '', 'Watching', '', 'Competing in'][game.type] ?? ''} ${game.name}`.trim();
  return p.activities.find((a) => a.type === 4)?.state || WORDS[p.discord_status];
}

/**
 * Live Discord status from lanyard.rest, a free public service. It only knows people
 * who joined its Discord server. If it does not answer, visitors see nothing at all.
 */
export function DiscordStatus({ id, editing }: { id: string; editing: boolean }) {
  const still = useContext(StillContext);
  const [found, setFound] = useState<{ id: string; presence: Presence | null }>();
  useEffect(() => {
    if (still) return;
    const stop = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      const presence = await fetch(`https://api.lanyard.rest/v1/users/${id}`, { signal: stop.signal })
        .then(async (r) => answer.safeParse(await r.json()).data?.data ?? null).catch(() => null);
      if (!stop.signal.aborted) setFound({ id, presence });
    };
    void load();
    const timer = setInterval(load, 30_000);
    return () => { stop.abort(); clearInterval(timer); };
  }, [id, still]);

  if (found?.id !== id) return null;
  const { presence: p } = found;
  if (!p) return editing ? <p className="s-hint">Discord status is not available. Join discord.gg/lanyard first, then reload.</p> : null;
  return (
    <div className="c-discord" data-status={p.discord_status}>
      <i aria-hidden="true" />
      <p><b>{p.discord_user.global_name || p.discord_user.username}</b><span>{doing(p)}</span></p>
    </div>
  );
}
