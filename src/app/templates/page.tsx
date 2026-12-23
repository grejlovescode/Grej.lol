import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer, Header } from '@/components/Brand';
import { SitePreview } from '@/components/SitePreview';
import { ButtonLink } from '@/components/ui/Button';
import { TEMPLATE_SLUGS } from '@/lib/site/options';
import { SAMPLES, SAMPLE_VIEWS } from '@/templates/samples';
import { TEMPLATES } from '@/templates/themes';

export const metadata: Metadata = { title: 'Templates', description: 'Every GREJ.LOL template, with working previews on desktop and mobile.', alternates: { canonical: '/templates' } };

export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap pt-36 pb-24">
        <h1 className="display text-[clamp(36px,5vw,72px)]">Templates</h1>
        <p className="mt-5 max-w-[56ch] text-lg text-smoke">Each one is a different way to arrange a person, not a different color. All of them are free, and you can switch at any time. The people shown are invented.</p>
        <ul className="mt-20 grid gap-28">
          {TEMPLATE_SLUGS.map((slug) => {
            const t = TEMPLATES[slug];
            return (
              <li key={slug} className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_200px]">
                <Link href={`/templates/${slug}`} aria-label={`Open the ${t.name} preview`}><SitePreview views={SAMPLE_VIEWS} site={SAMPLES[slug]} label={`${t.name} on a desktop`} style={{ aspectRatio: '16 / 9.5' }} /></Link>
                <SitePreview views={SAMPLE_VIEWS} site={SAMPLES[slug]} device="mobile" label={`${t.name} on a phone`} style={{ aspectRatio: '9 / 18' }} className="self-end max-lg:hidden" />
                <div className="flex flex-wrap items-end justify-between gap-6 lg:col-span-2">
                  <div><h2 className="display text-4xl">{t.name}</h2><p className="mt-3 max-w-[52ch] text-smoke">{t.line}</p></div>
                  <div className="flex flex-wrap items-center gap-5">
                    <span className="flex gap-1.5" role="img" aria-label={`${t.presets.length} palettes: ${t.presets.map((p) => p.name).join(', ')}`}>
                      {t.presets.map((p) => <i key={p.id} className="h-8 w-8 border border-line" style={{ background: `linear-gradient(115deg, ${p.colors.background} 55%, ${p.colors.accent} 55%)` }} />)}
                    </span>
                    <ButtonLink href={`/templates/${slug}`}>Open preview</ButtonLink>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
      <Footer />
    </>
  );
}
