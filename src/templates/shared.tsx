import { createContext, useContext, type ReactNode } from 'react';
import type { SiteMeta } from '@/lib/site/badges';
import type { Project, Section, SiteDoc, SocialLink } from '@/lib/site/types';
import { embedFor, linkText } from '@/lib/site/urls';

export type CardProps = {
  site: SiteDoc;
  /** True inside the editor: empty places show a hint instead of disappearing. */
  editing: boolean;
  /** Turns project links into plain blocks, for thumbnails and the editor canvas. */
  inert: boolean;
  meta: SiteMeta;
};

/** True inside thumbnails. They often sit inside a link, and links cannot be nested. */
export const StillContext = createContext(false);

export const visibleLinks = (site: SiteDoc, editing: boolean) =>
  site.links.filter((l) => l.visible && (l.url !== '' || editing));

export const visibleProjects = (site: SiteDoc) => site.projects.filter((p) => p.visible && p.title !== '');

function isEmpty(section: Section, site: SiteDoc): boolean {
  switch (section.type) {
    case 'text': return section.config.body.trim() === '';
    case 'projects': return visibleProjects(site).length === 0;
    case 'list': return !section.config.rows.some((r) => r.label || r.detail);
    case 'quote': return section.config.text.trim() === '';
    case 'gallery': return !section.config.images.some((i) => i.url);
    case 'music':
    case 'video': return embedFor(section.config.url) === null;
  }
}

/** Sections worth drawing. Visitors never see an empty heading. */
export const visibleSections = (site: SiteDoc, editing: boolean) =>
  site.sections.filter((s) => s.visible && (editing || !isEmpty(s, site)));

export const sectionTitle = (s: Section) => ('title' in s.config ? s.config.title : '');

export const Hint = ({ children }: { children: ReactNode }) => <p className="s-hint">{children}</p>;

/** Paragraphs from plain text: blank lines split, single line breaks are kept. */
export function Prose({ text }: { text: string }) {
  return (
    <div className="s-prose">
      {text.split(/\n{2,}/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}

/** A link that is counted in the owner's analytics. In the editor it is not clickable. */
export function SiteLink({ link, children, className, title }: { link: SocialLink; children: ReactNode; className?: string; title?: string }) {
  if (useContext(StillContext)) return <span className={className}>{children}</span>;
  return (
    <a className={className} title={title} href={link.url || undefined} target="_blank" rel="me noopener noreferrer" data-track="link_click" data-target={linkText(link)}>
      {children}
    </a>
  );
}

export function ProjectLink({ project, children, className }: { project: Project; children: ReactNode; className?: string }) {
  const still = useContext(StillContext);
  if (!project.url || still) return <div className={className}>{children}</div>;
  return (
    <a className={className} href={project.url} target="_blank" rel="noopener noreferrer" data-track="project_click" data-target={project.title}>
      {children}
    </a>
  );
}

/** The owner's name, with the effect they picked. */
export function Name({ children, site }: { children: string; site: SiteDoc }) {
  const effect = site.theme.effects.name;
  return effect === 'none' ? children : <span className={`s-name-${effect}`} style={effect === 'typewriter' ? { animationTimingFunction: `steps(${children.length + 1})` } : undefined}>{children}</span>;
}

export const Views = ({ views }: { views: number }) => (
  <p className="s-views" data-views>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="2.800" /></svg>
    {views.toLocaleString('en')}<span className="s-sr"> views</span>
  </p>
);

const Projects = ({ projects }: { projects: Project[] }) => (
  <ul className="c-projects">
    {projects.map((p) => (
      <li key={p.id}>
        <ProjectLink project={p} className="c-project hv">
          {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" decoding="async" />}
          <div><h3>{p.title}</h3>{p.description && <p>{p.description}</p>}</div>
          {p.url && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 16 17 7M9 7h8v8" /></svg>}
        </ProjectLink>
      </li>
    ))}
  </ul>
);

export function SectionContent({ section, site, editing }: { section: Section; site: SiteDoc; editing: boolean }) {
  const still = useContext(StillContext);
  if (editing && isEmpty(section, site)) {
    const hints: Record<Section['type'], string> = {
      text: 'Write something here.',
      projects: 'Your projects will appear here.',
      list: 'Add rows of label and detail.',
      quote: 'Add a line worth reading twice.',
      gallery: 'Add some images.',
      music: 'Paste a Spotify, SoundCloud or Apple Music link.',
      video: 'Paste a YouTube or Vimeo link.',
    };
    return <Hint>{hints[section.type]}</Hint>;
  }

  switch (section.type) {
    case 'text':
      return <Prose text={section.config.body} />;
    case 'projects':
      return <Projects projects={visibleProjects(site)} />;
    case 'list':
      return (
        <dl className="s-list">
          {section.config.rows.filter((r) => r.label || r.detail).map((r, i) => (
            <div key={i}><dt>{r.label}</dt><dd>{r.detail}</dd></div>
          ))}
        </dl>
      );
    case 'quote':
      return (
        <figure className="s-quote">
          <blockquote>{section.config.text}</blockquote>
          {section.config.source && <figcaption>{section.config.source}</figcaption>}
        </figure>
      );
    case 'gallery':
      return (
        <div className="s-gallery" data-count={Math.min(section.config.images.length, 4)}>
          {section.config.images.filter((i) => i.url).map((i, n) => <img key={n} src={i.url} alt={i.alt} loading="lazy" decoding="async" />)}
        </div>
      );
    case 'music':
    case 'video': {
      const embed = embedFor(section.config.url);
      if (embed && still) return <div className="s-embed" style={embed.ratio ? { aspectRatio: embed.ratio } : { height: embed.height ?? undefined }} />;
      return embed && (
        <iframe
          className="s-embed" src={embed.src} title={section.config.title || embed.title} loading="lazy" allowFullScreen
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          style={embed.ratio ? { aspectRatio: embed.ratio } : { height: embed.height ?? undefined }}
        />
      );
    }
  }
}
