import { DeleteForm, DiscoveryForm, EmailForm, PasswordForm, UsernameForm } from '@/components/dashboard/SettingsForms';
import { requireSite, requireUser } from '@/lib/data/account';
import { siteHost } from '@/lib/env';

const Block = ({ title, about, children }: { title: string; about: string; children: React.ReactNode }) => (
  <section className="grid gap-x-16 gap-y-5 border-t border-ash py-10 md:grid-cols-[1fr_1.4fr]">
    <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1.5 max-w-[38ch] text-[15px] text-smoke">{about}</p></div>
    <div className="max-w-md">{children}</div>
  </section>
);

export default async function Page() {
  const [user, account] = await Promise.all([requireUser(), requireSite()]);
  return (
    <>
      <h1 className="display mb-10 text-4xl">Settings</h1>
      <Block title="Username" about="This is your address. The old one stops working straight away, and someone else can take it."><UsernameForm current={account.username} host={siteHost} /></Block>
      <Block title="Discovery" about="Explore lists published sites. Your link works either way."><DiscoveryForm category={account.category} discoverable={account.discoverable} /></Block>
      <Block title="Email" about="Used to log in and to reset your password. It never appears on your site."><EmailForm current={user.email} pending={user.newEmail} /></Block>
      <Block title="Password" about="Choose one you do not use anywhere else."><PasswordForm hasPassword={user.hasPassword} /></Block>
      <Block title="Delete account" about="Removes your account, your site, your uploads and your statistics. This cannot be undone."><DeleteForm username={account.username} /></Block>
    </>
  );
}
