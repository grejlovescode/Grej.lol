import { linkText } from '@/lib/site/urls';
import { Hint, Name, Views, linkDetail, ProjectLink, SectionContent, sectionTitle, SiteLink, visibleSections, type LinksView, type ProjectsView, type TemplateProps } from '../shared';

const Links: LinksView = ({ links }) => (
  <ul className="ix-rows">
    {links.map((l) => (
      <li key={l.id}><SiteLink link={l} className="ix-row hv"><b>{linkText(l)}</b><span>{linkDetail(l)}</span></SiteLink></li>
    ))}
  </ul>
);

const Projects: ProjectsView = ({ projects }) => (
  <ul className="ix-rows">
    {projects.map((p) => (
      <li key={p.id} className="rv">
        <ProjectLink project={p} className="ix-project hv">
          <h3>{p.title}</h3>
          <p>{p.description}</p>
          {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" decoding="async" />}
        </ProjectLink>
      </li>
    ))}
  </ul>
);

export function Index({ site, editing, inert, views }: TemplateProps) {
  const { profile, theme: { layout } } = site;
  const name = profile.displayName || (editing ? 'Your name' : '');
  const sections = visibleSections(site, editing);
  const contents = sections.filter((s) => sectionTitle(s));

  return (
    <div className="ix-page">
      <header className="ix-margin" data-edit="profile">
        {layout.showAvatar && profile.avatarUrl && <img className="ix-avatar rv" src={profile.avatarUrl} alt={name} />}
        <h1 className="rv"><Name site={site}>{name}</Name></h1>
        {((layout.showStatus && profile.status) || (layout.showLocation && profile.location)) && (
          <p className="ix-meta rv">
            {layout.showStatus && profile.status && <span>{profile.status}</span>}
            {layout.showLocation && profile.location && <span>{profile.location}</span>}
          </p>
        )}
        {contents.length > 1 && (
          <nav className="ix-contents rv" aria-label="Contents">
            <ol>{contents.map((s) => <li key={s.id}>{inert ? <span>{sectionTitle(s)}</span> : <a className="hv" href={`#s-${s.id}`}>{sectionTitle(s)}</a>}</li>)}</ol>
          </nav>
        )}
      </header>
      <div className="ix-main">
        {layout.showBio && (profile.bio ? <p className="ix-lead rv" data-edit="profile">{profile.bio}</p> : editing && <div className="ix-lead" data-edit="profile"><Hint>Write a short biography.</Hint></div>)}
        {layout.showCover && profile.coverUrl && <img className="ix-cover rv" src={profile.coverUrl} alt="" data-edit="profile" />}
        {sections.map((s) => (
          <section key={s.id} id={inert ? undefined : `s-${s.id}`} className={`ix-section ix-k-${s.type}`} data-edit={`section:${s.id}`}>
            {sectionTitle(s) && <h2 className="rv">{sectionTitle(s)}</h2>}
            <div className="rv"><SectionContent section={s} site={site} editing={editing} Links={Links} Projects={Projects} /></div>
          </section>
        ))}
        {layout.showViews && <Views views={views} />}
      </div>
    </div>
  );
}
