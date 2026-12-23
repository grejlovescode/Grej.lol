'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/dashboard', 'Overview'], ['/dashboard/links', 'Links'], ['/dashboard/projects', 'Projects'], ['/dashboard/templates', 'Templates'], ['/dashboard/settings', 'Settings']] as const;

export function DashboardNav({ moderator }: { moderator: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex gap-6 text-[15px] font-medium">
      {[...LINKS, ...(moderator ? [['/moderation', 'Moderation'] as const] : [])].map(([href, text]) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} className="shrink-0 border-b-2 border-transparent py-2 text-smoke hover:text-bone aria-[current]:border-sakura aria-[current]:text-bone">{text}</Link>
      ))}
    </nav>
  );
}
