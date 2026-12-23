'use client';

import type { Account } from '@/lib/data/account';
import { SaveStatus } from '../editor/Editor';
import { LinksPanel, ProjectsPanel } from '../editor/panels';
import { useEditor } from '../editor/useEditor';
import { Button } from '../ui/Button';
import { Note } from '../ui/fields';

/** The editor's own list panels, with the same autosave, on a page of their own. */
export function ContentEditor({ account, what }: { account: Pick<Account, 'site' | 'revision' | 'publishedRevision' | 'profileId' | 'suspended'>; what: 'links' | 'projects' }) {
  const editor = useEditor(account);
  const Panel = what === 'links' ? LinksPanel : ProjectsPanel;
  return (
    <div className="max-w-2xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-4xl">{what === 'links' ? 'Social links' : 'Projects'}</h1>
        <div className="flex items-center gap-4">
          <SaveStatus state={editor.saveState} onRetry={() => void editor.save()} />
          {editor.live && !account.suspended && <Button look="primary" size="sm" busy={editor.publishing} disabled={editor.upToDate} onClick={() => void editor.publish()}>{editor.upToDate ? 'Published' : 'Publish changes'}</Button>}
        </div>
      </div>
      {editor.error && <div className="mb-6"><Note tone="error">{editor.error}</Note></div>}
      <Panel doc={editor.doc} edit={editor.edit} profileId={account.profileId} />
    </div>
  );
}
