'use client';

import type { CSSProperties, ReactNode } from 'react';
import { linkText } from '@/lib/site/urls';
import type { SocialLink } from '@/lib/site/types';
import { SECTION_TYPES } from '@/lib/site/options';
import { BadgeRow } from './Badges';
import { TypedBio } from './Bio';
import { DiscordStatus } from './Discord';
import { BRAND, PlatformIcon } from './PlatformIcon';
import { Hint, Name, SectionContent, sectionTitle, SiteLink, Views, visibleLinks, visibleSections, type CardProps } from './shared';
import { Slab, Turntable, type Face } from './space/Scene';

/** More than this and they would bump into each other. The rest sit on the card. */
const IN_ORBIT = 9;

function Links({ links, site, className, orbit }: { links: SocialLink[]; site: CardProps['site']; className: string; orbit?: boolean }) {
  const { layout } = site.theme;
  const words = layout.linkStyle === 'buttons';
  return (
    <ul className={className} data-edit="links" data-color={layout.linkColor} data-glow={layout.linkGlow || undefined} data-words={words || undefined} style={orbit ? ({ '--n': links.length } as CSSProperties) : undefined}>
      {links.map((l, i) => (
        <li key={l.id} style={{ '--brand': BRAND[l.platform] ?? 'var(--text)', ...(orbit && { '--i': i }) } as CSSProperties}>
          <SiteLink link={l} className="hv" title={linkText(l)}>
            <PlatformIcon platform={l.platform} />
            <span className={words ? undefined : 's-sr'}>{linkText(l)}</span>
          </SiteLink>
        </li>
      ))}
    </ul>
  );
}

/** The page itself: one main card, and another for each extra section. */
export function Card({ site, editing, meta, focus }: CardProps) {
  const { profile, theme: { layout, effects }, template } = site;
  const name = profile.displayName || (editing ? 'Your name' : '');
  const initial = [...name][0];
  const links = visibleLinks(site, editing);
  const orbiting = template === 'orbit' ? links.slice(0, IN_ORBIT) : [];
  const still = links.slice(orbiting.length);
  const facts = [layout.showStatus && profile.status, layout.showLocation && profile.location].filter(Boolean);
  const badges = meta.badges.filter((b) => !layout.hiddenBadges.includes(b));
  const bare = template === 'bare' || template === 'poster';

  const avatar = layout.showAvatar && (profile.avatarUrl
    ? <img className="c-avatar" src={profile.avatarUrl} alt={name} draggable={false} />
    : <span className="c-avatar c-initial" aria-hidden="true">{initial}</span>);

  const main = (
    <Slab layout={layout} bare={bare} before={template === 'banner' && <div className="c-cover">{profile.coverUrl && <img src={profile.coverUrl} alt="" />}</div>}>
      {template === 'orbit'
        ? <div className="c-orbit">{avatar}{orbiting.length > 0 && <Links links={orbiting} site={site} className="c-moons" orbit />}</div>
        : avatar}
      <div className="c-who">
        <div className="c-name"><h1><Name site={site}>{name}</Name></h1><BadgeRow badges={badges} /></div>
        {layout.showBio && (profile.bio ? (effects.bio === 'typewriter' ? <TypedBio key={profile.bio} text={profile.bio} /> : <p className="c-bio">{profile.bio}</p>) : editing && <Hint>Write a short bio.</Hint>)}
        {facts.length > 0 && <p className="c-facts">{facts.map((m) => <span key={String(m)}>{m}</span>)}</p>}
        {effects.discordId && <DiscordStatus id={effects.discordId} full={effects.discordCard === 'full'} editing={editing} />}
        {still.length > 0 && <Links links={still} site={site} className={`c-${layout.linkStyle}`} />}
        {(layout.showViews || layout.showUid) && (
          <div className="c-foot">
            {layout.showViews && <Views views={meta.views} />}
            {layout.showUid && <p data-uid>UID {meta.uid}</p>}
          </div>
        )}
      </div>
    </Slab>
  );
  const sections = visibleSections(site, editing).map((s) => ({
    s,
    body: (
      <Slab layout={layout} bare={bare}>
        {sectionTitle(s) && <h2>{sectionTitle(s)}</h2>}
        <SectionContent section={s} site={site} editing={editing} />
      </Slab>
    ),
  }));

  if (template === 'prism' || template === 'tunnel') {
    const faces: Face[] = [
      { id: 'main', name: name || 'Profile', node: <header className="c-card c-main" data-edit="profile">{main}</header> },
      ...sections.map(({ s, body }): Face => ({
        id: s.id, name: sectionTitle(s) || SECTION_TYPES[s.type].name, node: <section className={`c-card c-k-${s.type}`} data-edit={`section:${s.id}`}>{body}</section>,
      })),
    ];
    const blank: ReactNode = <div className="c-card c-blank"><Slab layout={layout} bare={false}><span>{initial}</span></Slab></div>;
    return <div className="c-stage"><Turntable kind={template} faces={faces} blanks={blank} focus={focus} /></div>;
  }
  return (
    <div className="c-stage">
      <header className="c-card c-main rv" data-edit="profile" style={{ '--len': Math.max(3, [...name].length) } as CSSProperties}>{main}</header>
      {sections.map(({ s, body }) => <section key={s.id} className={`c-card c-k-${s.type} rv`} data-edit={`section:${s.id}`}>{body}</section>)}
    </div>
  );
}
