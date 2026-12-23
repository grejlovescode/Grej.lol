import { Mark } from '@/components/Brand';
import { Note } from '@/components/ui/fields';
import { isConfigured } from '@/lib/env';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col px-[clamp(18px,4vw,64px)] py-7">
        <Mark />
        <main className="my-auto w-full max-w-[400px] py-14">
          {!isConfigured && <div className="mb-8"><Note tone="error">Accounts are off: this server has no Supabase project configured. See .env.example.</Note></div>}
          {children}
        </main>
      </div>
      {/* The door: the same slash as the front page, open on this side. */}
      <div aria-hidden="true" className="relative overflow-hidden max-lg:hidden">
        <div className="absolute inset-0 bg-[linear-gradient(200deg,#3b2029,#160f12_55%,#0a090a)] [clip-path:polygon(34%_0,100%_0,100%_100%,0_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_62%_42%,#ffb7ca,#ffb7ca00)] opacity-80 [clip-path:polygon(52%_0,74%_0,40%_100%,18%_100%)]" />
        <div className="absolute inset-0 bg-sakura opacity-90 [clip-path:polygon(57%_0,66%_0,32%_100%,23%_100%)]" />
      </div>
    </div>
  );
}
