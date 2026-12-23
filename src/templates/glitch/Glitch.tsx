'use client';

import { motion, useDragControls, useReducedMotion } from 'framer-motion';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { FONTS } from '@/lib/site/options';
import { linkText } from '@/lib/site/urls';
import { Hint, Name, Views, linkDetail, ProjectLink, SectionContent, sectionTitle, SiteLink, visibleSections, type LinksView, type ProjectsView, type TemplateProps } from '../shared';

const Links: LinksView = ({ links }) => (
  <ul className="gl-links">
    {links.map((l) => (
      <li key={l.id}><SiteLink link={l} className="hv"><b>{linkText(l)}</b><span>{linkDetail(l)}</span></SiteLink></li>
    ))}
  </ul>
);

const Projects: ProjectsView = ({ projects }) => (
  <ul className="gl-projects">
    {projects.map((p) => (
      <li key={p.id}>
        <ProjectLink project={p} className="hv">
          {p.imageUrl && <span className="gl-print"><img src={p.imageUrl} alt="" loading="lazy" decoding="async" /></span>}
          <h3>{p.title}</h3>
          {p.description && <p>{p.description}</p>}
        </ProjectLink>
      </li>
    ))}
  </ul>
);

/** A loose piece of the page. It is picked up by its title bar, so touch scrolling still works. */
function Piece({ title, edit, kind, loose, children }: { title: string; edit: string; kind: string; loose: boolean; children: ReactNode }) {
  const controls = useDragControls();
  const reduced = useReducedMotion();
  return (
    <motion.section
      className={`gl-piece gl-k-${kind}`} data-edit={edit} drag={loose} dragListener={false} dragControls={controls}
      dragMomentum={!reduced} dragTransition={{ power: 0.25, timeConstant: 180 }} whileDrag={{ zIndex: 5, scale: 1.02 }}
    >
      <div className="gl-bar" data-loose={loose || undefined} onPointerDown={loose ? (e) => controls.start(e) : undefined}>
        {title ? <h2>{title}</h2> : <span aria-hidden="true" />}
        <i aria-hidden="true" />
      </div>
      <div className="gl-inside rv">{children}</div>
    </motion.section>
  );
}

const STRIPS = [0, 1, 2, 3];

export function Glitch({ site, editing, inert, views }: TemplateProps) {
  const { profile, theme: { layout, typography } } = site;
  const head = useRef<HTMLElement>(null);
  const name = profile.displayName || (editing ? 'Your name' : '');
  const lines = name.split(/\s+/).filter(Boolean);
  const longest = Math.max(4, ...lines.map((w) => w.length));
  const loose = !inert && layout.variant === 'a';

  // The name is cut into strips; moving across it pulls them apart.
  const onMove = (e: React.PointerEvent) => {
    const box = head.current?.getBoundingClientRect();
    if (box) head.current?.style.setProperty('--pull', String((e.clientX - box.left) / box.width - 0.5));
  };

  return (
    <>
      <header className="gl-head" data-edit="profile" ref={head} onPointerMove={onMove}>
        <h1 aria-label={name} style={{ '--fit': longest * (FONTS[typography.headingFont].width + typography.letterSpacing) } as CSSProperties}>
          {STRIPS.map((i) => (
            <span key={i} aria-hidden="true" className="gl-strip" style={{ '--i': i } as CSSProperties}>
              {lines.map((l, n) => <span key={n}><Name site={site}>{l}</Name></span>)}
            </span>
          ))}
        </h1>
        {layout.showAvatar && profile.avatarUrl && <img className="gl-avatar rv" src={profile.avatarUrl} alt={name} />}
        {layout.showLocation && profile.location && <p className="gl-place">{profile.location}</p>}
      </header>
      {layout.showStatus && profile.status && (
        <div className="gl-tape" data-edit="profile">
          <p>{profile.status}</p>
          <div aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <span key={i}>{profile.status}</span>)}</div>
        </div>
      )}
      <div className="gl-table">
        {layout.showCover && profile.coverUrl && <img className="gl-cover rv" src={profile.coverUrl} alt="" data-edit="profile" />}
        {layout.showBio && (profile.bio || editing) && (
          <Piece title="" edit="profile" kind="bio" loose={loose}>{profile.bio ? <p>{profile.bio}</p> : <Hint>Write a short biography.</Hint>}</Piece>
        )}
        {visibleSections(site, editing).map((s) => (
          <Piece key={s.id} title={sectionTitle(s)} edit={`section:${s.id}`} kind={s.type} loose={loose}>
            <SectionContent section={s} site={site} editing={editing} Links={Links} Projects={Projects} />
          </Piece>
        ))}
        {layout.showViews && <Views views={views} />}
      </div>
    </>
  );
}
