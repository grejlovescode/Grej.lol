import type { Metadata } from 'next';
import { RegisterForm } from '@/components/AuthForms';
import { siteHost } from '@/lib/env';
import { cleanUsername } from '@/lib/username';

export const metadata: Metadata = { title: 'Create your space' };

export default async function Page({ searchParams }: PageProps<'/register'>) {
  const { username } = await searchParams;
  return <RegisterForm username={typeof username === 'string' ? cleanUsername(username) : ''} host={siteHost} />;
}
