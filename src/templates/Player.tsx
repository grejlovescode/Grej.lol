'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Effects } from '@/lib/site/types';

const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

function mix(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
  return order;
}

const Glyph = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;

/** The owner's playlist. It starts after the enter screen, or when someone presses play. */
export function Player({ effects, play }: { effects: Effects; play: boolean }) {
  const { tracks, shuffle, pulse, volume, showPlayer } = effects;
  const box = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [order, setOrder] = useState(() => tracks.map((_, i) => i));
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(volume);
  const [time, setTime] = useState({ now: 0, all: 0 });
  // Reading the sound needs permission from the file's host. Without it the song plays, but nothing pulses.
  const [plain, setPlain] = useState(false);
  const wanted = useRef(false);
  const failures = useRef(0);
  const sound = useRef<{ context: AudioContext; meter: AnalyserNode; from: HTMLAudioElement } | null>(null);
  const track = tracks[order[at] ?? 0] ?? tracks[0]!;

  const start = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    wanted.current = true;
    if (pulse && !plain && sound.current?.from !== el) {
      try {
        const context = sound.current?.context ?? new AudioContext();
        const meter = context.createAnalyser();
        meter.fftSize = 256;
        meter.smoothingTimeConstant = 0.6;
        context.createMediaElementSource(el).connect(meter).connect(context.destination);
        sound.current = { context, meter, from: el };
      } catch { /* no pulse, still music */ }
    }
    void sound.current?.context.resume();
    // A refusal is not an error: the button simply stays on "play".
    el.play().catch(() => {});
  }, [plain, pulse]);

  const go = useCallback((to: number) => { setAt(((to % tracks.length) + tracks.length) % tracks.length); setTime({ now: 0, all: 0 }); }, [tracks.length]);

  useEffect(() => { if (audio.current) audio.current.volume = level; }, [level, plain]);
  useEffect(() => { if (shuffle) setTimeout(() => setOrder(mix(tracks.length))); }, [shuffle, tracks.length]);
  useEffect(() => { if (play) start(); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps
  // Without a play button in sight, the music starts by itself. Most browsers refuse that on a first visit, so the first
  // click or key anywhere starts it too. The control itself has its own say.
  useEffect(() => {
    if (showPlayer) return;
    start();
    const first = (e: Event) => {
      if (box.current?.contains(e.target as Node)) return done();
      start();
      done();
    };
    const done = () => { removeEventListener('pointerup', first); removeEventListener('keydown', first); };
    addEventListener('pointerup', first);
    addEventListener('keydown', first);
    return done;
  }, [showPlayer, start]);
  // A new song keeps playing if the last one was.
  useEffect(() => { if (wanted.current) start(); }, [track.id, plain, start]);
  useEffect(() => () => { void sound.current?.context.close(); }, []);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !on || !showPlayer) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title || 'Untitled', artist: track.artist, artwork: track.coverUrl ? [{ src: track.coverUrl }] : [] });
    navigator.mediaSession.setActionHandler('nexttrack', () => go(at + 1));
    navigator.mediaSession.setActionHandler('previoustrack', () => go(at - 1));
  }, [track, on, at, go, showPlayer]);

  // The bass, as --beat between 0 and 1. The card and the 3D backgrounds listen to it.
  useEffect(() => {
    const root = box.current?.closest<HTMLElement>('.site');
    if (!root || !on || !pulse || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bins = new Uint8Array(128);
    let frame = 0, peak = 60, beat = 0;
    const loop = () => {
      const meter = sound.current?.meter;
      if (meter) {
        meter.getByteFrequencyData(bins);
        const bass = (bins[1]! + bins[2]! + bins[3]! + bins[4]!) / 4;
        peak = Math.max(40, peak * 0.997, bass);
        const hit = Math.max(0, bass / peak - 0.55) / 0.45;
        beat = Math.max(hit, beat * 0.9);
        root.style.setProperty('--beat', beat.toFixed(3));
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); root.style.setProperty('--beat', '0'); };
  }, [on, pulse]);

  const many = tracks.length > 1;
  const toggle = () => { if (on) { wanted.current = false; audio.current?.pause(); } else start(); };
  const loudness = (
    <input type="range" min={0} max={1} step={0.05} value={level} onChange={(e) => { setLevel(Number(e.target.value)); if (!showPlayer && !on) start(); }} aria-label="Volume" />
  );
  return (
    <div ref={box} className={showPlayer ? 's-player' : 's-player s-volume'} data-on={on || undefined} role="group" aria-label="Music">
      <audio
        key={plain ? 'plain' : 'open'} ref={audio} src={track.url} crossOrigin={pulse && !plain ? 'anonymous' : undefined} preload="none" loop={!many}
        onPlay={() => { failures.current = 0; setOn(true); }} onPause={(e) => { if (!e.currentTarget.ended) setOn(false); }}
        onTimeUpdate={(e) => setTime({ now: e.currentTarget.currentTime, all: e.currentTarget.duration })}
        onEnded={() => go(at + 1)}
        onError={() => {
          if (pulse && !plain) setPlain(true);
          else if (many && failures.current++ < tracks.length) go(at + 1);
          else { wanted.current = false; setOn(false); }
        }}
      />
      {!showPlayer && (
        <>
          <button type="button" aria-label={on ? 'Pause music' : 'Play music'} onClick={toggle}>
            <Glyph d={on ? 'M4 9v6h4l6 5V4L8 9zM16 8a5 5 0 0 1 0 8zM17 4.500a9 9 0 0 1 0 15v-2a7 7 0 0 0 0-11z' : 'M4 9v6h4l6 5V4L8 9zM16.500 9.500l1.200-1.200 5 5-1.200 1.200zM21.500 8.300l1.200 1.200-5 5-1.200-1.200z'} />
          </button>
          {loudness}
        </>
      )}
      {showPlayer && open && (
        <ol id="playlist">
          {order.map((n, i) => {
            const t = tracks[n];
            return t && (
              <li key={t.id}>
                <button type="button" aria-current={i === at ? 'true' : undefined} onClick={() => { wanted.current = true; if (i === at) start(); else go(i); }}>
                  <b>{t.title || 'Untitled'}</b>{t.artist && <span>{t.artist}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {showPlayer && <div className="s-now">
        {track.coverUrl && <img src={track.coverUrl} alt="" />}
        <button type="button" className="s-play" aria-label={on ? 'Pause music' : 'Play music'} onClick={toggle}>
          <Glyph d={on ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
        </button>
        <div className="s-song">
          <p><b data-song>{track.title || 'Untitled'}</b>{track.artist && <span> {track.artist}</span>}</p>
          <div>
            <input type="range" min={0} max={time.all || 1} step={0.1} value={Math.min(time.now, time.all || 1)} aria-label="Position in the song" aria-valuetext={clock(time.now)}
              onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }} />
            <time>{clock(time.now)}</time>
          </div>
        </div>
      </div>}
      {showPlayer && <div className="s-more">
        {many && <button type="button" aria-label="Previous song" onClick={() => go(at - 1)}><Glyph d="M6 5h2.500v14H6zM20 5v14L9.500 12z" /></button>}
        {many && <button type="button" aria-label="Next song" onClick={() => go(at + 1)}><Glyph d="M15.500 5H18v14h-2.500zM4 5l10.500 7L4 19z" /></button>}
        {many && <button type="button" aria-label="Playlist" aria-expanded={open} aria-controls="playlist" onClick={() => setOpen(!open)}><Glyph d="M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z" /></button>}
        {loudness}
      </div>}
    </div>
  );
}
