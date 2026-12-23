import Link from 'next/link';

export const REPO = 'https://github.com/grejlovescode/Grej.lol';

export function Mark({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="font-display text-[17px] font-bold tracking-[-0.03em] [font-stretch:112%]" aria-label="GREJ.LOL">
      GREJ.LOL<span className="text-sakura">/</span>
    </Link>
  );
}

/** along: stays on screen for as long as the box around it does. */
export function Header({ along = false }: { along?: boolean }) {
  return (
    <header className={`inset-x-0 top-0 ${along ? 'sticky [&_a]:pointer-events-auto' : 'absolute z-30'}`}>
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <Mark />
        <nav aria-label="Main" className="flex items-center gap-1 text-[15px] font-medium sm:gap-2">
          <Link className="px-3 py-2 text-bone hover:text-sakura" href="/explore">Explore</Link>
          <Link className="px-3 py-2 text-bone hover:text-sakura" href="/login">Log in</Link>
          <Link className="px-3 py-2 text-bone hover:text-sakura max-sm:hidden" href="/register">Create your space</Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const links = 'text-smoke hover:text-bone';
  return (
    <footer className="wrap flex flex-wrap items-baseline justify-between gap-x-12 gap-y-6 py-12 text-[15px]">
      <Mark />
      <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2">
        <Link className={links} href="/explore">Explore</Link>
        <Link className={links} href="/report">Report a site</Link>
        <a className={links} href={REPO}>Source on GitHub</a>
        <a className={links} href={`${REPO}/blob/main/LICENSE`}>MIT license</a>
      </nav>
    </footer>
  );
}
