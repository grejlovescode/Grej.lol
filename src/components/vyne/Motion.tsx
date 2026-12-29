'use client';

import { useLayoutEffect, useRef } from 'react';
import { start } from './animate';

/** Brings the page around it to life. Without scripts the page is still complete, only still. */
export function Motion() {
  const here = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => start(here.current!.closest<HTMLElement>('.vyne')!), []);
  return <span ref={here} hidden />;
}
