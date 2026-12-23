'use client';

import { useEffect, useRef } from 'react';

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
