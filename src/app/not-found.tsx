import { ButtonLink } from '@/components/ui/Button';
import { WorldBack } from '@/components/WorldBack';
import { Mark } from '@/components/Brand';

export default function NotFound() {
  return (
    <div className="relative isolate">
    <WorldBack world="vortex" className="max-lg:opacity-55" />
    <div className="wrap flex min-h-svh flex-col py-7">
      <Mark />
      <main className="my-auto py-16">
        <h1 className="display max-w-[14ch] text-[clamp(44px,8.6vw,136px)]">There is no page here</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-bone/85">The address may have changed, or it was never right.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/" look="primary" size="lg">Go to the front page</ButtonLink>
          <ButtonLink href="/explore" size="lg">Explore profiles</ButtonLink>
        </div>
      </main>
    </div>
    </div>
  );
}
