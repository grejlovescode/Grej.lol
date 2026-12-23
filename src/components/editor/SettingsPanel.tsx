'use client';

import Link from 'next/link';
import { Button } from '../ui/Button';
import { Group } from './controls';
import { ShareLink } from '../ShareLink';
import type { Editor } from './useEditor';

export function SettingsPanel({ editor, username, host, suspended }: { editor: Editor; username: string; host: string; suspended: boolean }) {
  return (
    <>
      <Group title="Address">
        <ShareLink host={host} username={username} live={editor.live && !suspended} />
        <p className="text-sm text-smoke">Change your username, discovery and account in <Link href="/dashboard/settings" className="text-bone underline underline-offset-4">account settings</Link>.</p>
      </Group>
      <Group title="Publishing">
        <p className="text-[15px] text-smoke">
          {suspended ? 'This site is suspended.' : !editor.live ? 'Only you can see this site. Publish it when you are ready.'
            : editor.upToDate ? 'Your site is live and up to date.' : 'Your site is live. Newer changes here are private until you publish them.'}
        </p>
        <div className="flex flex-wrap gap-2">
          {!suspended && !(editor.live && editor.upToDate) && <Button busy={editor.publishing} onClick={() => void editor.publish()}>{editor.live ? 'Publish changes' : 'Publish'}</Button>}
          {editor.live && <Button look="danger" busy={editor.publishing} onClick={() => void editor.unpublish()}>Unpublish</Button>}
        </div>
      </Group>
      <Group title="Shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[15px]">
          {[['Undo', 'Ctrl or ⌘ + Z'], ['Redo', 'Ctrl or ⌘ + Shift + Z'], ['Save now', 'Ctrl or ⌘ + S']].map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="text-smoke">{v}</dd></div>)}
        </dl>
      </Group>
    </>
  );
}
