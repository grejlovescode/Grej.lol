'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { publishSite, saveSite, unpublishSite } from '@/lib/actions/site';
import type { SiteDoc } from '@/lib/site/types';

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';

type History = { past: SiteDoc[]; doc: SiteDoc; future: SiteDoc[]; lastKey: string | null; lastAt: number };
type Action =
  | { type: 'edit'; change: (doc: SiteDoc) => SiteDoc; key: string | null; at: number }
  | { type: 'undo' }
  | { type: 'redo' };

const DEPTH = 100;
const MERGE_MS = 900;

export function historyReducer(h: History, action: Action): History {
  switch (action.type) {
    case 'edit': {
      const doc = action.change(h.doc);
      if (doc === h.doc) return h;
      // Typing a word or dragging a slider is one step back, not forty.
      const merge = action.key !== null && action.key === h.lastKey && action.at - h.lastAt < MERGE_MS && h.past.length > 0;
      return { past: merge ? h.past : [...h.past, h.doc].slice(-DEPTH), doc, future: [], lastKey: action.key, lastAt: action.at };
    }
    case 'undo': {
      const doc = h.past.at(-1);
      return doc ? { past: h.past.slice(0, -1), doc, future: [h.doc, ...h.future], lastKey: null, lastAt: 0 } : h;
    }
    case 'redo': {
      const [doc, ...future] = h.future;
      return doc ? { past: [...h.past, h.doc], doc, future, lastKey: null, lastAt: 0 } : h;
    }
  }
}

export const startHistory = (doc: SiteDoc): History => ({ past: [], doc, future: [], lastKey: null, lastAt: 0 });

const AUTOSAVE_MS = 900;

/** The draft being edited: history, autosave and publishing. Used by the editor and the dashboard lists. */
export function useEditor(initial: { site: SiteDoc; revision: number; publishedRevision: number | null }) {
  const [history, dispatch] = useReducer(historyReducer, initial.site, startHistory);
  const { doc } = history;
  const [savedDoc, setSavedDoc] = useState(initial.site);
  const [revision, setRevision] = useState(initial.revision);
  const [publishedRevision, setPublishedRevision] = useState(initial.publishedRevision);
  const [status, setStatus] = useState<'idle' | 'saving' | 'error' | 'conflict'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  // One save at a time, always of the newest draft, with the revision the last one returned.
  const latest = useRef(doc);
  const clean = useRef(initial.site);
  const rev = useRef(initial.revision);
  const running = useRef<Promise<boolean> | null>(null);
  useEffect(() => { latest.current = doc; }, [doc]);

  const saveOnce = useCallback((): Promise<boolean> => {
    if (running.current) return running.current;
    const sending = latest.current;
    if (sending === clean.current) return Promise.resolve(true);
    setStatus('saving');
    const job = saveSite(sending, rev.current)
      .catch(() => ({ ok: false as const, error: 'Could not reach the server. Your changes are still here.', code: 'network' }))
      .then((result) => {
        running.current = null;
        if (!result.ok) {
          setStatus(result.code === 'GR004' ? 'conflict' : 'error');
          setError(result.error);
          return false;
        }
        rev.current = result.data;
        clean.current = sending;
        setRevision(result.data);
        setSavedDoc(sending);
        setStatus('idle');
        setError(null);
        return true;
      });
    running.current = job;
    return job;
  }, []);

  /** Resolves once everything typed so far is stored, including edits made while a save was on its way. */
  const save = useCallback(async () => {
    while (latest.current !== clean.current) if (!(await saveOnce())) return false;
    return true;
  }, [saveOnce]);

  const dirty = doc !== savedDoc;
  useEffect(() => {
    if (!dirty || status === 'conflict') return;
    const timer = setTimeout(() => void saveOnce(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
    // `status` is read, not awaited: an error is retried on the next edit or by hand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, savedDoc, dirty, saveOnce]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = useCallback((change: (doc: SiteDoc) => SiteDoc, key: string | null = null) => dispatch({ type: 'edit', change, key, at: Date.now() }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  const run = async (action: () => Promise<{ ok: boolean; error?: string }>, onDone: () => void) => {
    setPublishing(true);
    try {
      if (!(await save())) return false;
      const result = await action();
      if (result.ok) { onDone(); setError(null); } else setError(result.error ?? null);
      return result.ok;
    } catch {
      setError('Could not reach the server. Try again in a moment.');
      return false;
    } finally {
      setPublishing(false);
    }
  };
  const publish = () => run(publishSite, () => setPublishedRevision(rev.current));
  const unpublish = () => run(unpublishSite, () => setPublishedRevision(null));

  const saveState: SaveState = status !== 'idle' && (dirty || status === 'conflict') ? status : dirty ? 'unsaved' : 'saved';
  return {
    doc, edit, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0,
    save, saveState, error, publish, unpublish, publishing,
    live: publishedRevision !== null, upToDate: publishedRevision === revision && !dirty,
  };
}
export type Editor = ReturnType<typeof useEditor>;
export type Edit = Editor['edit'];
