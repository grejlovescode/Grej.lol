'use client';

import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { StillContext } from './shared';

const CALM = '(prefers-reduced-motion: reduce)';
const watchMotion = (changed: () => void) => {
  const query = matchMedia(CALM);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** Types each line of the bio in turn. The whole text is always in the page for search engines and screen readers. */
export function TypedBio({ text }: { text: string }) {
  const still = useContext(StillContext);
  const lines = text.split('\n').filter((l) => l.trim());
  const [at, setAt] = useState({ line: 0, count: 0, back: false });
  const moving = useSyncExternalStore(watchMotion, () => !matchMedia(CALM).matches, () => false) && !still;
  const line = lines[at.line % lines.length] ?? '';

  useEffect(() => {
    if (!moving) return;
    const full = at.count >= line.length && !at.back;
    if (full && lines.length < 2) return;
    const timer = setTimeout(() => {
      if (full) setAt({ ...at, back: true });
      else if (at.back && at.count <= 0) setAt({ line: at.line + 1, count: 0, back: false });
      else setAt({ ...at, count: Math.min(at.count, line.length) + (at.back ? -1 : 1) });
    }, full ? 2200 : at.back ? 22 : 48);
    return () => clearTimeout(timer);
  });

  if (!moving) return <p className="c-bio">{text}</p>;
  return (
    <p className="c-bio c-typed">
      <span className="s-sr">{text}</span>
      {/* Invisible copies hold the height of the longest line, so the card never jumps. */}
      {lines.map((l, i) => <span key={i} className="c-hold" aria-hidden="true">{l}</span>)}
      <span aria-hidden="true" data-typed>{line.slice(0, Math.max(0, at.count))}<i className="c-caret" /></span>
    </p>
  );
}
