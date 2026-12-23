'use client';

import type { PointerEvent } from 'react';
import { linkText } from '@/lib/site/urls';
import { BadgeRow } from './Badges';
import { TypedBio } from './Bio';
import { DiscordStatus } from './Discord';
import { BRAND, PlatformIcon } from './PlatformIcon';
import { Hint, Name, SectionContent, sectionTitle, SiteLink, Views, visibleLinks, visibleSections, type CardProps } from './shared';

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

/** The page itself: one main card, and a smaller one for each extra section. */
export function Card({ site, editing, inert, meta }: CardProps) {
  const { profile, theme: { layout, effects } } = site;
  const name = profile.displayName || (editing ? 'Your name' : '');
  const tilt = layout.cardTilt && !inert;
  const links = visibleLinks(site, editing);
  const facts = [layout.showStatus && profile.status, layout.showLocation && profile.location].filter(Boolean);
  const badges = meta.badges.filter((b) => !layout.hiddenBadges.includes(b));

  return (
    <div className="c-stage">
      <header className="c-card c-main rv" data-edit="profile" onPointerMove={tilt ? lean : undefined} onPointerLeave={tilt ? rest : undefined}>
        {site.template === 'banner' && <div className="c-cover">{profile.coverUrl && <img src={profile.coverUrl} alt="" />}</div>}
        <div className="c-inside">
          {layout.showAvatar && (profile.avatarUrl
            ? <img className="c-avatar" src={profile.avatarUrl} alt={name} />
            : <span className="c-avatar c-initial" aria-hidden="true">{[...name][0]}</span>)}
          <div className="c-who">
            <div className="c-name"><h1><Name site={site}>{name}</Name></h1><BadgeRow badges={badges} /></div>
            {layout.showBio && (profile.bio ? (effects.bio === 'typewriter' ? <TypedBio key={profile.bio} text={profile.bio} /> : <p className="c-bio">{profile.bio}</p>) : editing && <Hint>Write a short bio.</Hint>)}
            {facts.length > 0 && <p className="c-facts">{facts.map((m) => <span key={String(m)}>{m}</span>)}</p>}
            {effects.discordId && <DiscordStatus id={effects.discordId} editing={editing} />}
            {links.length > 0 && (
              <ul className={`c-${layout.linkStyle}`} data-edit="links" data-color={layout.linkColor} data-glow={layout.linkGlow || undefined}>
                {links.map((l) => (
                  <li key={l.id} style={{ '--brand': BRAND[l.platform] ?? 'var(--text)' } as React.CSSProperties}>
                    <SiteLink link={l} className="hv" title={linkText(l)}>
                      <PlatformIcon platform={l.platform} />
                      <span className={layout.linkStyle === 'icons' ? 's-sr' : undefined}>{linkText(l)}</span>
                    </SiteLink>
                  </li>
                ))}
              </ul>
            )}
            {(layout.showViews || layout.showUid) && (
              <div className="c-foot">
                {layout.showViews && <Views views={meta.views} />}
                {layout.showUid && <p data-uid>UID {meta.uid}</p>}
              </div>
            )}
          </div>
        </div>
      </header>
      {visibleSections(site, editing).map((s) => (
        <section key={s.id} className={`c-card c-k-${s.type} rv`} data-edit={`section:${s.id}`}>
          <div className="c-inside">
            {sectionTitle(s) && <h2>{sectionTitle(s)}</h2>}
            <SectionContent section={s} site={site} editing={editing} />
          </div>
        </section>
      ))}
    </div>
  );
}
