'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { continueWithDiscord, login, register, requestReset, setPassword } from '@/lib/actions/auth';
import { Button } from './ui/Button';
import { Note, TextField } from './ui/fields';

const inline = 'font-medium text-bone underline decoration-line underline-offset-4 hover:decoration-sakura';

function Sent({ title, email, children }: { title: string; email: string; children: React.ReactNode }) {
  return (
    <div role="status" className="grid gap-4">
      <h1 className="display text-[clamp(38px,4.2vw,60px)]">{title}</h1>
      <p className="text-smoke">{children} <span className="font-medium break-all text-bone">{email}</span>. It can take a minute, and it sometimes lands in spam.</p>
    </div>
  );
}

/** Stands above the email form, and only when the server has Discord login. */
function WithDiscord({ next }: { next: string }) {
  const [state, action, busy] = useActionState(continueWithDiscord, null);
  return (
    <form action={action} className="grid gap-5">
      {state && !state.ok && <Note tone="error">{state.error}</Note>}
      <input type="hidden" name="next" value={next} />
      <Button type="submit" size="lg" busy={busy} className="w-full">Continue with Discord</Button>
      <p className="flex items-center gap-4 text-sm text-smoke before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with your email</p>
    </form>
  );
}

export function LoginForm({ next, notice, discord }: { discord: boolean; next?: string; notice?: { tone: 'success' | 'error'; text: string } }) {
  const [state, action, busy] = useActionState(login, null);
  return (
    <div className="grid gap-5">
      <h1 className="display mb-3 text-[clamp(38px,4.2vw,60px)]">Welcome back</h1>
      {notice && !state && <Note tone={notice.tone}>{notice.text}</Note>}
      {discord && <WithDiscord next={next ?? ''} />}
      <form action={action} className="grid gap-5">
        {state && !state.ok && <Note tone="error">{state.error}</Note>}
        <input type="hidden" name="next" value={next ?? ''} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" look="primary" size="lg" busy={busy} className="mt-2 w-full">{busy ? 'Logging in' : 'Log in'}</Button>
        <p className="flex flex-wrap justify-between gap-2 text-[15px] text-smoke">
          <Link className={inline} href="/forgot-password">Forgot your password?</Link>
          <Link className={inline} href="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
}

export function RegisterForm({ username, host, discord }: { discord: boolean; username: string; host: string }) {
  const [state, action, busy] = useActionState(register, null);
  if (state?.ok) return <Sent title="Check your email" email={state.data.email}>We sent a confirmation link to</Sent>;
  return (
    <div className="grid gap-5">
      <div className="mb-3 grid gap-3">
        <h1 className="display text-[clamp(38px,4.2vw,60px)]">Create your space</h1>
        {username && <p className="text-smoke">You will claim <span className="font-medium break-all text-bone">{host}/{username}</span> in the next step.</p>}
      </div>
      {discord && <WithDiscord next={`/claim${username ? `?username=${encodeURIComponent(username)}` : ''}`} />}
      <form action={action} className="grid gap-5">
        {state && !state.ok && <Note tone="error">{state.error}</Note>}
        <input type="hidden" name="username" value={username} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required hint="Only used for your account. It never appears on your site." />
        <TextField label="Password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required hint="At least 10 characters." />
        <Button type="submit" look="primary" size="lg" busy={busy} className="mt-2 w-full">{busy ? 'Creating account' : 'Create account'}</Button>
        <p className="text-[15px] text-smoke">Already have an account? <Link className={inline} href="/login">Log in</Link></p>
      </form>
    </div>
  );
}

export function ForgotForm() {
  const [state, action, busy] = useActionState(requestReset, null);
  if (state?.ok) return <Sent title="Check your email" email={state.data.email}>If there is an account for it, we sent a reset link to</Sent>;
  return (
    <form action={action} className="grid gap-5">
      <h1 className="display mb-3 text-[clamp(38px,4.2vw,60px)]">Reset your password</h1>
      {state && !state.ok && <Note tone="error">{state.error}</Note>}
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <Button type="submit" look="primary" size="lg" busy={busy} className="mt-2 w-full">{busy ? 'Sending' : 'Send reset link'}</Button>
      <p className="text-[15px]"><Link className={inline} href="/login">Back to log in</Link></p>
    </form>
  );
}

export function ResetForm() {
  const [state, action, busy] = useActionState(setPassword, null);
  return (
    <form action={action} className="grid gap-5">
      <h1 className="display mb-3 text-[clamp(38px,4.2vw,60px)]">Choose a new password</h1>
      {state && !state.ok && <Note tone="error">{state.error}</Note>}
      <input type="hidden" name="then" value="dashboard" />
      <TextField label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required hint="At least 10 characters." />
      <Button type="submit" look="primary" size="lg" busy={busy} className="mt-2 w-full">{busy ? 'Saving' : 'Save password'}</Button>
    </form>
  );
}
