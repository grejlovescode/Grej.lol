'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TemplateSlug } from '@/lib/site/options';
import { SAMPLES, SAMPLE_VIEWS } from '@/templates/samples';
import { TEMPLATES } from '@/templates/themes';
import { SitePreview } from '../SitePreview';
import { useName } from './Claim';

const ORDER: TemplateSlug[] = ['afterdark', 'monolith', 'index', 'glitch'];

/** Four doors: the one you point at opens. */
export function Showcase() {
  const [open, setOpen] = useState(0);
  const { name } = useName();
  return (
    <ul className="flex gap-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:gap-y-9 max-sm:grid-cols-1">
      {ORDER.map((slug, i) => {
        const site = SAMPLES[slug];
        return (
          <li key={slug} className="min-w-0 transition-[flex-grow] duration-700 ease-out lg:basis-0" style={{ flexGrow: open === i ? 5.2 : 1 }}>
            <Link href={`/templates/${slug}`} onPointerEnter={() => setOpen(i)} onFocus={() => setOpen(i)} className="group block">
              <div className="relative h-[480px] overflow-hidden max-lg:h-auto">
                <SitePreview views={SAMPLE_VIEWS} site={{ ...site, profile: { ...site.profile, displayName: name || site.profile.displayName } }} label={`${TEMPLATES[slug].name} template, sample content`} className="h-full max-lg:aspect-[4/3] lg:w-[max(100%,768px)]" />
              </div>
              <span className="mt-3.5 block text-lg font-semibold group-hover:text-sakura">{TEMPLATES[slug].name}</span>
              <span className={`block max-w-[44ch] text-[15px] text-smoke lg:h-12 ${open === i ? '' : 'lg:invisible'}`}>{TEMPLATES[slug].line}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
