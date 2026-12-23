import type { ReactNode } from 'react';
import { BADGES, type Badge } from '@/lib/site/badges';

const ART: Record<Badge, ReactNode> = {
  staff: <path d="M15.500 2 8 22M6 6.500 2 12l4 5.500M18 6.500l4 5.500-4 5.500" />,
  verified: <><path d="m12 2 2.700 2 3.300-.2 1 3.200 2.700 2L20.600 12l1.100 3-2.700 2-1 3.200-3.300-.2L12 22l-2.700-2-3.300.2-1-3.200-2.700-2 1.100-3-1.100-3L5 7l1-3.200 3.300.2Z" /><path d="m8.300 12.200 2.600 2.600 4.800-5.300" /></>,
  featured: <path d="M12 2.500c.8 5.400 3.600 8.500 9 9.500-5.400 1-8.200 4.100-9 9.500-.8-5.400-3.600-8.500-9-9.500 5.400-1 8.200-4.100 9-9.500Z" />,
  early: <path d="M3 17h18M6.500 17a5.500 5.500 0 0 1 11 0M12 4v4M4.500 8.500 7 11M19.500 8.500 17 11M7 21h10" />,
  contributor: <><circle cx="6" cy="5.500" r="2.500" /><circle cx="6" cy="18.500" r="2.500" /><circle cx="18" cy="8" r="2.500" /><path d="M6 8v8M18 10.500c0 4-6 3-11 5.800" /></>,
  hunter: <><ellipse cx="12" cy="14" rx="4.500" ry="6.500" /><path d="M9 8.500a3 3 0 0 1 6 0M12 8v12M7.500 12 3.500 10M16.500 12l4-2M7.500 16l-4 2.500M16.500 16l4 2.500M9.500 5.500 8 3M14.500 5.500 16 3" /></>,
};

export const BadgeIcon = ({ badge }: { badge: Badge }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ART[badge]}</svg>
);

/** The name of each badge shows on hover and is always there for screen readers. */
export const BadgeRow = ({ badges }: { badges: Badge[] }) => badges.length > 0 && (
  <ul className="c-badges" aria-label="Badges">
    {badges.map((b) => <li key={b} data-tip={BADGES[b].name}><BadgeIcon badge={b} /><span className="s-sr">{BADGES[b].name}</span></li>)}
  </ul>
);
