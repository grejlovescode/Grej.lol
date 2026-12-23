import { TemplatePicker } from '@/components/TemplatePicker';
import { requireSite } from '@/lib/data/account';
import { listTemplates } from '@/lib/data/public';
import { defaultTheme, TEMPLATES } from '@/templates/themes';

export default async function Page() {
  const [{ site }, templates] = await Promise.all([requireSite(), listTemplates()]);
  return (
    <>
      <h1 className="display text-4xl">Templates</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-smoke">Your own content in every design. Switching keeps all of it. Colors and fonts start fresh from the new template, and your live site stays as it is until you publish.</p>
      <TemplatePicker
        current={site.template}
        picks={templates.map((t) => ({
          slug: t.slug, name: t.name, line: t.description, preset: TEMPLATES[t.slug].presets[0].id,
          site: t.slug === site.template ? site : { ...site, template: t.slug, theme: defaultTheme(t.slug) },
        }))}
      />
    </>
  );
}
