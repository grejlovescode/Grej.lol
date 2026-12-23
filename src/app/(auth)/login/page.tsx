import type { Metadata } from 'next';
import { LoginForm } from '@/components/AuthForms';
import { discordLoginOn } from '@/lib/data/discord';

export const metadata: Metadata = { title: 'Log in' };

export default async function Page({ searchParams }: PageProps<'/login'>) {
  const { next, link, deleted, discord } = await searchParams;
  const notice = deleted
    ? { tone: 'success' as const, text: 'Your account and your site are deleted.' }
    : link ? { tone: 'error' as const, text: 'That link has expired or was already used. Log in, or ask for a new one.' } : discord
      ? { tone: 'error' as const, text: 'Discord did not let you in. Your Discord account needs a confirmed email. Try again, or use your email here.' } : undefined;
  return <LoginForm discord={await discordLoginOn()} next={typeof next === 'string' ? next : undefined} notice={notice} />;
}
