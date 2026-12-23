import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ButtonLink } from '@/components/ui/Button';
import { TEMPLATE_SLUGS } from '@/lib/site/options';
import { SAMPLES, SAMPLE_VIEWS } from '@/templates/samples';
import { SiteRenderer } from '@/templates/SiteRenderer';
import { TEMPLATES } from '@/templates/themes';

export const dynamicParams = false;
export const generateStaticParams = () => TEMPLATE_SLUGS.map((slug) => ({ slug }));

const find = (slug: string) => TEMPLATE_SLUGS.find((s) => s === slug);

export async function generateMetadata({ params }: PageProps<'/templates/[slug]'>): Promise<Metadata> {
  const slug = find((await params).slug);
  return slug ? { title: `${TEMPLATES[slug].name} template`, description: TEMPLATES[slug].line, alternates: { canonical: `/templates/${slug}` } } : {};
}

export default async function Page({ params }: PageProps<'/templates/[slug]'>) {
  const slug = find((await params).slug);
  if (!slug) notFound();
  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 bg-void px-4 text-[15px]">
        <p className="min-w-0 truncate"><strong>{TEMPLATES[slug].name}</strong> <span className="text-smoke max-sm:hidden">with sample content</span></p>
        <div className="flex gap-2">
          <ButtonLink size="sm" look="plain" href="/templates">All templates</ButtonLink>
          <ButtonLink size="sm" look="primary" href="/dashboard/templates">Use this</ButtonLink>
        </div>
      </div>
      <main><SiteRenderer views={SAMPLE_VIEWS} site={SAMPLES[slug]} screen="calc(100svh - 56px)" /></main>
    </>
  );
}
