'use client';

import { useActionState } from 'react';
import { moderate, reportSite } from '@/lib/actions/moderation';
import { REASONS } from '@/lib/reports';
import { BADGES, type Badge } from '@/lib/site/badges';
import { Button } from './ui/Button';
import { Note, SelectField, TextArea, TextField } from './ui/fields';

export function ReportForm({ username }: { username: string }) {
  const [state, action, busy] = useActionState(reportSite, null);
  if (state?.ok) return <Note tone="success">Thank you. Your report is with the moderators.</Note>;
  return (
    <form action={action} className="grid max-w-md gap-5">
      {state && !state.ok && <Note tone="error">{state.error}</Note>}
      <TextField label="Username of the site" name="username" defaultValue={username} autoCapitalize="none" autoComplete="off" required />
      <SelectField label="What is wrong?" name="reason" options={REASONS} defaultValue="impersonation" />
      <TextArea label="Details" name="details" rows={5} maxLength={1000} hint="Optional. Tell us where to look." />
      <Button type="submit" look="primary" size="lg" className="justify-self-start" busy={busy}>{busy ? 'Sending' : 'Send report'}</Button>
    </form>
  );
}

const LABELS = { suspend: 'Suspend site', unsuspend: 'Lift suspension', feature: 'Feature', unfeature: 'Stop featuring', dismiss: 'Dismiss reports' } as const;
const VERIFY = { 'grant:verified': 'Verify', 'revoke:verified': 'Remove Verified' } as const;
const BUTTONS = { ...LABELS, ...VERIFY };
type Act = keyof typeof BUTTONS;

const BADGE_LABELS = Object.fromEntries((Object.keys(BADGES) as Badge[]).filter((b) => b !== 'featured')
  .flatMap((b) => [[`grant:${b}`, `Give the ${BADGES[b].name} badge`], [`revoke:${b}`, `Take the ${BADGES[b].name} badge`]]));

export function ModerateButtons({ username, actions }: { username: string; actions: Act[] }) {
  const [state, action, busy] = useActionState(moderate, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="username" value={username} />
      {actions.map((a) => <Button key={a} type="submit" name="action" value={a} size="sm" look={a === 'suspend' ? 'danger' : 'solid'} busy={busy}>{BUTTONS[a]}</Button>)}
      {state && !state.ok && <p role="alert" className="text-sm text-alarm">{state.error}</p>}
    </form>
  );
}

export function ModerateByName() {
  const [state, action, busy] = useActionState(moderate, null);
  return (
    <form action={action} className="grid max-w-md gap-4">
      <TextField label="Username" name="username" autoCapitalize="none" autoComplete="off" required />
      <SelectField label="Action" name="action" options={{ ...LABELS, ...BADGE_LABELS }} defaultValue="feature" />
      {state && <Note tone={state.ok ? 'success' : 'error'}>{state.ok ? state.data : state.error}</Note>}
      <Button type="submit" className="justify-self-start" busy={busy}>Apply</Button>
    </form>
  );
}
