import type { CSSProperties } from 'react';
import { FONTS } from '@/lib/site/options';
import { linkText } from '@/lib/site/urls';
import { Hint, Name, Views, linkDetail, ProjectLink, SectionContent, sectionTitle, SiteLink, visibleSections, type LinksView, type ProjectsView, type TemplateProps } from '../shared';

const Links: LinksView = ({ links }) => (
  <ul className="mo-links">
    {links.map((l) => (
      <li key={l.id}><SiteLink link={l} className="hv"><b>{linkText(l)}</b><span>{linkDetail(l)}</span></SiteLink></li>
    ))}
  </ul>
);

const Projects: ProjectsView = ({ projects }) => (
  <ul className="mo-projects">
    {projects.map((p) => (
      <li key={p.id} className="rv">
        <ProjectLink project={p} className="mo-project hv">
          {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" decoding="async" />}
          <div><h3>{p.title}</h3>{p.description && <p>{p.description}</p>}</div>
        </ProjectLink>
      </li>
    ))}
  </ul>
);

export function Monolith({ site, editing, views }: TemplateProps) {
  const { profile, theme: { layout, typography } } = site;
  const name = profile.displayName || (editing ? 'Your name' : '');
  // Each word becomes its own course of stone, cut to the full width of the page.
  const words = name.split(/\s+/).filter(Boolean);
  const lines = words.length > 4 ? [...words.slice(0, 3), words.slice(3).join(' ')] : words;
  const { width } = FONTS[typography.headingFont];
  const fit = (chars: number) => Math.max(1, chars) * (width + typography.letterSpacing);
  const longest = fit(Math.max(...lines.map((l) => l.length), 1));

  return (
    <>
      <header className="mo-head" data-edit="profile">
        {((layout.showStatus && profile.status) || (layout.showLocation && profile.location)) && (
          <div className="mo-strip">
            {layout.showStatus && profile.status && <span className="mo-status">{profile.status}</span>}
            {layout.showLocation && profile.location && <span>{profile.location}</span>}
          </div>
        )}
        <h1 className="mo-name" aria-label={name} style={{ '--longest': longest } as CSSProperties}>
          {lines.map((l, i) => (
            <span key={i} aria-hidden="true" className="rv" style={{ '--fit': fit(l.length) } as CSSProperties}><Name site={site}>{l}</Name></span>
          ))}
        </h1>
      </header>
      <div className="mo-body">
        {((layout.showBio && (profile.bio || editing)) || (layout.showAvatar && profile.avatarUrl)) && (
          <div className="mo-intro rv" data-edit="profile">
            {layout.showAvatar && profile.avatarUrl && <img className="mo-avatar" src={profile.avatarUrl} alt={name} />}
            {layout.showBio && (profile.bio ? <p className="mo-bio">{profile.bio}</p> : editing && <Hint>Write a short biography.</Hint>)}
          </div>
        )}
        {layout.showCover && profile.coverUrl && <img className="mo-cover rv" src={profile.coverUrl} alt="" data-edit="profile" />}
        {visibleSections(site, editing).map((s) => (
          <section key={s.id} className={`mo-slab mo-k-${s.type}`} data-edit={`section:${s.id}`}>
            {sectionTitle(s) && <h2 className="rv">{sectionTitle(s)}</h2>}
            <div className="mo-content rv"><SectionContent section={s} site={site} editing={editing} Links={Links} Projects={Projects} /></div>
          </section>
        ))}
        {layout.showViews && <Views views={views} />}
      </div>
    </>
  );
}
