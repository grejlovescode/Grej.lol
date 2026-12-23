'use client';

import { useEffect, useRef, useState } from 'react';

export function EnterScreen({ text, onEnter }: { text: string; onEnter: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus({ preventScroll: true });
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = overflow; };
  }, []);
  return <button ref={button} type="button" className="s-enter" onClick={onEnter}><span>{text || 'click to enter'}</span></button>;
}

/** The owner's own track. It starts after the enter screen, or when someone presses play. */
export function AudioPlayer({ src, title, volume, play }: { src: string; title: string; volume: number; play: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState(volume);

  useEffect(() => { if (audio.current) audio.current.volume = level; }, [level]);
  // A refusal is not an error: the button simply stays on "play".
  useEffect(() => { if (play) audio.current?.play().catch(() => {}); }, [play]);

  const toggle = () => {
    const el = audio.current;
    if (el) { if (el.paused) el.play().catch(() => {}); else el.pause(); }
  };
  return (
    <div className="s-audio" data-on={on || undefined}>
      <audio ref={audio} src={src} loop preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} />
      <button type="button" onClick={toggle} aria-label={on ? 'Pause music' : 'Play music'}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{on ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4v16l13-8z" />}</svg>
      </button>
      {title && <span>{title}</span>}
      <input type="range" min={0} max={1} step={0.05} value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Volume" />
    </div>
  );
}
