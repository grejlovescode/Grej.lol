'use client';

import type { PointerEvent } from 'react';
import { linkText } from '@/lib/site/urls';
import { PlatformIcon } from '../PlatformIcon';
import { Hint, Name, ProjectLink, SectionContent, sectionTitle, SiteLink, Views, visibleSections, type LinksView, type ProjectsView, type TemplateProps } from '../shared';

const Links: LinksView = ({ links }) => (
  <ul className="ad-icons">
    {links.map((l) => (
      <li key={l.id}><SiteLink link={l} className="hv" title={linkText(l)}><PlatformIcon platform={l.platform} /><span className="s-sr">{linkText(l)}</span></SiteLink></li>
    ))}
  </ul>
);

const Projects: ProjectsView = ({ projects }) => (
  <ul className="ad-projects">
    {projects.map((p) => (
      <li key={p.id}>
        <ProjectLink project={p} className="ad-project hv">
          {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" decoding="async" />}
          <div><h3>{p.title}</h3>{p.description && <p>{p.description}</p>}</div>
          {p.url && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 16 17 7M9 7h8v8" /></svg>}
        </ProjectLink>
      </li>
    ))}
  </ul>
);

/** The card leans a few degrees towards the pointer. Mouse only. */
const lean = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 7}deg`);
  e.currentTarget.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -7}deg`);
};
const rest = (e: PointerEvent<HTMLElement>) => {
  e.currentTarget.style.removeProperty('--ry');
  e.currentTarget.style.removeProperty('--rx');
};

export function Afterdark({ site, editing, inert, views }: TemplateProps) {
  const { profile, theme: { layout } } = site;
  const name = profile.displayName || (editing ? 'Your name' : '');
  const sections = visibleSections(site, editing);
  // Links live on the main card, straight under the name. Everything else gets a card of its own.
  const links = sections.find((s) => s.type === 'links');
  const others = sections.filter((s) => s !== links);
  const tilt = layout.cardTilt && !inert;
  const meta = [layout.showStatus && profile.status, layout.showLocation && profile.location].filter(Boolean);

  return (
    <div className="ad-stage">
      <header className="ad-card ad-main rv" data-edit="profile" onPointerMove={tilt ? lean : undefined} onPointerLeave={tilt ? rest : undefined}>
        {layout.showCover && profile.coverUrl && <img className="ad-cover" src={profile.coverUrl} alt="" />}
        <div className="ad-inside">
          {layout.showAvatar && profile.avatarUrl && <img className="ad-avatar" src={profile.avatarUrl} alt={name} />}
          <h1><Name site={site}>{name}</Name></h1>
          {layout.showBio && (profile.bio ? <p className="ad-bio">{profile.bio}</p> : editing && <Hint>Write a short biography.</Hint>)}
          {meta.length > 0 && <p className="ad-meta">{meta.map((m) => <span key={String(m)}>{m}</span>)}</p>}
          {links && <div data-edit={`section:${links.id}`}><SectionContent section={links} site={site} editing={editing} Links={Links} Projects={Projects} /></div>}
          {layout.showViews && <Views views={views} />}
        </div>
      </header>
      {others.map((s) => (
        <section key={s.id} className={`ad-card ad-k-${s.type} rv`} data-edit={`section:${s.id}`}>
          <div className="ad-inside">
            {sectionTitle(s) && <h2>{sectionTitle(s)}</h2>}
            <SectionContent section={s} site={site} editing={editing} Links={Links} Projects={Projects} />
          </div>
        </section>
      ))}
    </div>
  );
}
