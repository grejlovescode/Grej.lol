import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Mark } from '@/components/Brand';
import { TemplatePicker } from '@/components/TemplatePicker';
import { getAccount, getAnswers } from '@/lib/data/account';
import { recommend } from '@/lib/onboarding';
import { SAMPLES } from '@/templates/samples';
import { applyPreset, defaultTheme, TEMPLATES } from '@/templates/themes';

export const metadata: Metadata = { title: 'Your four templates' };

export default async function Page() {
  const account = await getAccount();
  if (!account) redirect('/onboarding');
  const answers = await getAnswers();
  const picks = recommend(answers).map((r) => {
    const preset = TEMPLATES[r.template].presets.find((p) => p.id === r.preset)!;
    const sample = SAMPLES[r.template];
    return {
      slug: r.template, preset: r.preset, name: TEMPLATES[r.template].name, line: r.reason,
      site: { ...sample, theme: applyPreset(defaultTheme(r.template), preset), profile: { ...sample.profile, displayName: account.site.profile.displayName } },
    };
  });
  return (
    <>
      <header className="wrap flex h-20 items-center"><Mark /></header>
      <main className="wrap pb-24">
        <h1 className="display max-w-[14ch] text-[clamp(36px,5.4vw,80px)]">Four that fit your answers</h1>
        <p className="mt-5 max-w-[58ch] text-lg text-smoke">Best match first. Your name is real; the rest is sample content so you can judge the design. You can switch templates later and keep everything you write.</p>
        <TemplatePicker picks={picks} first />
      </main>
    </>
  );
}
