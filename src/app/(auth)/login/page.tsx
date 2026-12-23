import type { Metadata } from 'next';
import { LoginForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Log in' };

export default async function Page({ searchParams }: PageProps<'/login'>) {
  const { next, link, deleted } = await searchParams;
  const notice = deleted
    ? { tone: 'success' as const, text: 'Your account and your site are deleted.' }
    : link ? { tone: 'error' as const, text: 'That link has expired or was already used. Log in, or ask for a new one.' } : undefined;
  return <LoginForm next={typeof next === 'string' ? next : undefined} notice={notice} />;
}
