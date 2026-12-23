'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { finishQuestions } from '@/lib/actions/site';
import { AESTHETICS, ATMOSPHERES, FEATURES, GOALS, type Answers } from '@/lib/onboarding';
import { CATEGORIES } from '@/lib/site/options';
import { Mark } from '../Brand';
import { Button } from '../ui/Button';
import { Note, TextField } from '../ui/fields';
import { NAME_NOTES, useUsername } from './UsernameField';

type Single = 'identity' | 'goal' | 'aesthetic' | 'atmosphere';
const SINGLES: { key: Single; title: string; options: Record<string, string> }[] = [
  { key: 'identity', title: 'Who are you?', options: CATEGORIES },
  { key: 'goal', title: 'What do you want to create?', options: GOALS },
  { key: 'aesthetic', title: 'Which aesthetic do you prefer?', options: AESTHETICS },
  { key: 'atmosphere', title: 'What atmosphere should it have?', options: ATMOSPHERES },
];
const LAST = SINGLES.length + 1;

export function Questions({ host, username, displayName, answers }: { host: string; username: string; displayName: string; answers: Answers | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState(displayName);
  const [picked, setPicked] = useState<Partial<Answers>>(answers ?? { features: ['links', 'bio'] });
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const { name, status, set } = useUsername(username, answers ? username : undefined);
  const single = SINGLES[step - 1];
  const features = picked.features ?? [];

  const go = (to: number) => { setError(null); setStep(to); };
  const nameReady = (status === 'available' || status === 'unknown') && title.trim() !== '';

  const finish = () => start(async () => {
    const result = await finishQuestions({ username: name, displayName: title, answers: { ...picked, features } as Answers });
    if (result.ok) return router.push('/onboarding/templates');
    if (result.code === 'taken' || result.code?.startsWith('GR')) setStep(0);
    setError(result.error);
  });

  return (
    <div className="flex min-h-svh flex-col">
      <header className="wrap flex h-20 items-center justify-between gap-6">
        <Mark />
        <p className="text-sm text-smoke tabular-nums">Question {step + 1} of {LAST + 1}</p>
      </header>
      {/* The address fills in as you go: it is the thing being built. */}
      <div className="h-0.5 bg-ash" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={LAST + 1} aria-valuenow={step + 1}>
        <motion.div className="h-full origin-left bg-sakura" initial={false} animate={{ scaleX: (step + 1) / (LAST + 1) }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
      </div>
      <main className="wrap flex flex-1 flex-col justify-center py-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.22 }}
            onAnimationComplete={() => step > 0 && heading.current?.focus()}
          >
            {error && <div className="mb-8"><Note tone="error">{error}</Note></div>}
            {step === 0 && (
              <form onSubmit={(e) => { e.preventDefault(); if (nameReady) go(1); }}>
                <h1 className="display text-[clamp(34px,5.4vw,76px)]">Claim your address</h1>
                <label className="mt-10 flex flex-wrap items-baseline border-b-2 border-line pb-2 font-display text-[clamp(24px,4.4vw,58px)] font-semibold tracking-[-0.04em] [font-stretch:110%] focus-within:border-sakura">
                  <span className="text-smoke">{host}/</span>
                  <input
                    value={name} onChange={(e) => set(e.target.value)} autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} aria-label="Username" aria-describedby="name-note"
                    placeholder="you" className="w-full min-w-0 flex-1 basis-40 bg-transparent placeholder:text-line focus:outline-none"
                  />
                </label>
                <p id="name-note" role="status" className={`mt-3 ${status === 'available' ? 'text-moss' : status === 'taken' || status === 'reserved' ? 'text-alarm' : 'text-smoke'}`}>{NAME_NOTES[status]}</p>
                <div className="mt-8 max-w-md"><TextField label="Name on your site" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Your name or alias" required /></div>
                <Button type="submit" look="primary" size="lg" className="mt-10" disabled={!nameReady}>Continue</Button>
              </form>
            )}
            {single && (
              <fieldset>
                <legend className="contents"><h1 ref={heading} tabIndex={-1} className="display text-[clamp(34px,5.4vw,76px)] outline-none">{single.title}</h1></legend>
                <div className="mt-10 flex max-w-5xl flex-wrap gap-2.5">
                  {Object.entries(single.options).map(([key, text]) => (
                    <button
                      key={key} type="button" aria-pressed={picked[single.key] === key}
                      onClick={() => { setPicked((p) => ({ ...p, [single.key]: key })); go(step + 1); }}
                      className="slant-end bg-ash py-3.5 pr-10 pl-5 text-[clamp(17px,1.7vw,24px)] font-medium transition-colors hover:bg-bone hover:text-void focus-visible:bg-bone focus-visible:text-void aria-pressed:bg-sakura aria-pressed:text-void"
                    >{text}</button>
                  ))}
                </div>
              </fieldset>
            )}
            {step === LAST && (
              <fieldset>
                <legend className="contents"><h1 ref={heading} tabIndex={-1} className="display text-[clamp(34px,5.4vw,76px)] outline-none">Which features do you need?</h1></legend>
                <p className="mt-4 text-lg text-smoke">Pick as many as you like. You can add or remove all of them later.</p>
                <div className="mt-8 flex max-w-5xl flex-wrap gap-2.5">
                  {Object.entries(FEATURES).map(([k, text]) => {
                    const key = k as keyof typeof FEATURES;
                    return (
                      <label key={key} className="slant-end cursor-pointer bg-ash py-3.5 pr-10 pl-5 text-[clamp(17px,1.7vw,24px)] font-medium transition-colors hover:bg-line has-checked:bg-sakura has-checked:text-void has-focus-visible:underline">
                        <input
                          type="checkbox" className="sr-only" checked={features.includes(key)}
                          onChange={(e) => setPicked((p) => ({ ...p, features: e.target.checked ? [...features, key] : features.filter((f) => f !== key) }))}
                        />{text}
                      </label>
                    );
                  })}
                </div>
                <Button look="primary" size="lg" className="mt-10" busy={busy} onClick={finish}>{busy ? 'Matching templates' : 'Show my four templates'}</Button>
              </fieldset>
            )}
            {step > 0 && <Button look="plain" className="mt-10 -ml-5 block" onClick={() => go(step - 1)}>Back</Button>}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
