import type { Metadata } from 'next';
import { ResetForm } from '@/components/AuthForms';
import { requireUser } from '@/lib/data/account';

export const metadata: Metadata = { title: 'Choose a new password' };
export default async function Page() {
  await requireUser(); // the emailed link signs you in first
  return <ResetForm />;
}
