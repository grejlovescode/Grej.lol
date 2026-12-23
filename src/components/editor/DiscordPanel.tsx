'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { discordInvite, ownBot, presencePath, siteUrl, supabaseEnv } from '@/lib/env';
import { browserClient } from '@/lib/supabase/browser';
import { Button } from '../ui/Button';
import { Choice, Note, TextField } from '../ui/fields';
import { Group } from './controls';
import { useParts, type PanelProps } from './panels';

type Linked = { id: string; name: string; avatar: string; /** Discord is how they log in, so it cannot be taken away. */ only: boolean };
type State = 'checking' | 'off' | 'ready' | Linked;

/** Whether this server has Discord login set up. Without it the ID is typed by hand. */
async function discordIsOn(): Promise<boolean> {
  const { url, key } = supabaseEnv();
  const answer = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json() as { external?: { discord?: boolean } };
  return answer.external?.discord === true;
}

async function linkedAccount(): Promise<{ linked: Linked | null; unlink: () => Promise<boolean> }> {
  const { auth } = browserClient();
  const identities = (await auth.getUserIdentities()).data?.identities ?? [];
  const identity = identities.find((i) => i.provider === 'discord');
  if (!identity) return { linked: null, unlink: async () => false };
  const { provider_id, sub, full_name, name, avatar_url } = (identity.identity_data ?? {}) as Record<string, unknown>;
  const id = [provider_id, sub].find((v): v is string => typeof v === 'string' && /^\d{15,20}$/.test(v));
  if (!id) return { linked: null, unlink: async () => false };
  return {
    linked: { id, name: String(full_name || name || 'your account'), avatar: typeof avatar_url === 'string' && avatar_url.startsWith('https://cdn.discordapp.com/') ? avatar_url : '', only: identities.length === 1 },
    unlink: async () => !(await auth.unlinkIdentity(identity)).error,
  };
}

/** Whether our bot passes this person's activity on. Logging in with Discord alone does not start that. */
async function isShown(id: string): Promise<boolean> {
  return fetch(`${presencePath}/${id}`).then((r) => r.ok).catch(() => false);
}

export function DiscordPanel({ outcome, onSave, ...props }: PanelProps & { outcome: string | null; onSave: () => Promise<boolean> }) {
  const { effects: set, profile, theme: { effects: e } } = useParts(props);
  const [state, setState] = useState<State>('checking');
  const [shown, setShown] = useState(!ownBot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    outcome === 'failed' ? 'Discord was not connected. Nothing changed, so you can try again.'
      : outcome === 'alone' ? 'Your account is connected, but our bot could not add you to the Discord server. Press Show my activity to try again, or join it yourself and type /share.' : null,
  );
  const linked = typeof state === 'object' ? state : null;

  const show = useRef<(id: string) => void>(() => {});
  useEffect(() => { show.current = (id) => { if (e.discordId !== id) set({ discordId: id }); }; });

  const look = useCallback(async () => {
    try {
      const { linked } = await linkedAccount();
      // Fresh back from Discord: that yes was meant for this. Only once, so it can be cleared again.
      const fresh = linked && location.search === '?discord=linked';
      if (fresh) {
        history.replaceState(null, '', '/editor');
        show.current(linked.id);
      }
      if (ownBot && linked) setShown(fresh || (await isShown(linked.id)));
      setState(linked ?? ((await discordIsOn()) ? 'ready' : 'off'));
    } catch {
      setState('off');
    }
  }, []);
  useEffect(() => { void Promise.resolve().then(look); }, [look]);

  const connect = async () => {
    setBusy(true);
    setError(null);
    // The browser is about to leave this page.
    if (!(await onSave())) { setBusy(false); return; }
    const { auth } = browserClient();
    // An account that is already linked cannot be linked twice, so ask by logging in with it again.
    const ask = linked ? auth.signInWithOAuth.bind(auth) : auth.linkIdentity.bind(auth);
    const { error: refused } = await ask({ provider: 'discord', options: { ...(ownBot && { scopes: 'guilds.join' }), redirectTo: `${siteUrl}/auth/confirm?next=${encodeURIComponent('/editor?discord=linked')}` } });
    if (refused) { setBusy(false); setError('Discord could not be reached. Try again in a moment.'); }
  };
  const disconnect = async () => {
    setBusy(true);
    const ok = await linkedAccount().then((a) => a.unlink()).catch(() => false);
    setBusy(false);
    if (!ok) return setError('That did not work. Try again in a moment.');
    if (e.discordId === linked?.id) set({ discordId: '' });
    void look();
  };

  return (
    <>
      <Group title="Account">
        {error && <Note tone="error">{error}</Note>}
        {state === 'ready' && (
          <>
            <Button look="primary" busy={busy} onClick={() => void connect()}>Connect Discord</Button>
            {ownBot && <p className="text-sm text-smoke">Say yes on the next page and you are done. It adds you to our Discord server, because Discord only shares activity with bots on a server you are in.</p>}
          </>
        )}
        {linked && (
          <>
            <div className="flex items-center gap-3">
              {linked.avatar && <img src={linked.avatar} alt="" className="size-11 rounded-full" />}
              <p className="min-w-0 flex-1 truncate"><span className="block text-sm text-smoke">Connected</span><span className="font-medium">{linked.name}</span></p>
              {!linked.only && <Button size="sm" look="plain" busy={busy} onClick={() => void disconnect()}>Disconnect</Button>}
            </div>
            {!shown && (
              <>
                <Button look="primary" busy={busy} onClick={() => void connect()}>Show my activity</Button>
                <p className="text-sm text-smoke">Say yes on the next page and you are done. It adds you to our Discord server, because Discord only shares activity with bots on a server you are in.</p>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {shown && e.discordId !== linked.id && <Button size="sm" onClick={() => set({ discordId: linked.id })}>Show my activity</Button>}
              {linked.avatar && props.doc.profile.avatarUrl !== linked.avatar && <Button size="sm" onClick={() => profile({ avatarUrl: linked.avatar })}>Use my Discord avatar</Button>}
            </div>
          </>
        )}
        <TextField label="Discord user ID" value={e.discordId} maxLength={20} inputMode="numeric" placeholder="123456789012345678"
          hint={linked || state === 'ready' ? 'Filled in when you show your activity. Clear it to hide your status.' : 'In Discord, turn on Developer Mode under Advanced, then right-click your name and copy the ID.'}
          onChange={(ev) => set({ discordId: ev.target.value.replace(/\D/g, '') })} />
      </Group>
      <Group title="Activity">
        <p className="text-sm text-smoke">
          {ownBot && (linked || state === 'ready') ? 'Not showing? Join ' : 'Discord only shares activity with bots on a server you are in. Join '}<a className="font-medium text-bone underline underline-offset-4" href={discordInvite} target="_blank" rel="noopener noreferrer">{discordInvite.replace('https://', '')}</a> once{ownBot ? ' and type /share there. Anyone who has your Discord ID can read what our bot passes on. To stop it, type /share show:False or leave the server.' : ': that free service passes yours on, and anyone can read it there.'}
        </p>
        {e.discordId && <Choice label="Show" columns={2} value={e.discordCard} options={{ full: 'Full activity', status: 'One line' }} onChange={(discordCard) => set({ discordCard })} />}
      </Group>
    </>
  );
}
