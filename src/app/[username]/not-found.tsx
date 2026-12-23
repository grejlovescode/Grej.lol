import { ButtonLink } from '@/components/ui/Button';
import { Mark } from '@/components/Brand';

export default function NotFound() {
  return (
    <div className="wrap flex min-h-svh flex-col py-7">
      <Mark />
      <main className="my-auto py-16">
        <h1 className="display max-w-[14ch] text-[clamp(38px,6vw,88px)]">Nobody lives here yet</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-smoke">This address is free, or its owner has not published. If you were given this link, check the spelling.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/register" look="primary" size="lg">Create your space</ButtonLink>
          <ButtonLink href="/explore" size="lg">Explore profiles</ButtonLink>
        </div>
      </main>
    </div>
  );
}
