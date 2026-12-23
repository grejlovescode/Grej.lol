import { Mark } from '@/components/Brand';
import { WorldBack } from '@/components/WorldBack';
import { Note } from '@/components/ui/fields';
import { isConfigured } from '@/lib/env';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-svh overflow-hidden">
      <WorldBack world="hall" className="max-lg:opacity-35 lg:!left-[30%]" />
      <div className="flex min-h-svh flex-col px-[clamp(18px,4vw,64px)] py-7 lg:w-[56%] lg:bg-void lg:pr-[14vw] lg:[clip-path:polygon(0_0,100%_0,calc(100%_-_18svh)_100%,0_100%)]">
        <Mark />
        <main className="my-auto w-full max-w-[440px] py-14">
          {!isConfigured && <div className="mb-8"><Note tone="error">Accounts are off: this server has no Supabase project configured. See .env.example.</Note></div>}
          {children}
        </main>
      </div>
    </div>
  );
}
