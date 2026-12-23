import { admin, expect, login, mailLink, member, PASSWORD, PNG, test, unique } from './helpers';

test('username rules hold in the settings, and the old address stops working', async ({ page }) => {
  const [who, other] = await Promise.all([member('rename'), member('taken')]);
  await login(page, who);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Live and up to date')).toBeVisible();
  await page.goto('/dashboard/settings');
  const field = page.getByLabel('127.0.0.1:3000/');
  const change = page.getByRole('button', { name: 'Change username' });
  for (const [name, note] of [[other.username, 'Someone already lives there.'], ['dashboard', 'That name is reserved.'], ['x', /3 to 30 characters/]] as const) {
    await field.fill(name);
    await expect(page.getByRole('main').getByText(note)).toBeVisible();
    await expect(change).toBeDisabled();
  }
  const next = unique('renamed');
  await field.fill(next);
  await expect(change).toBeEnabled();
  await change.click();
  await expect(page.getByText('Your new address works now.')).toBeVisible();
  expect((await page.request.get(`/${who.username}`)).status()).toBe(404);
  expect((await page.request.get(`/${next}`)).status()).toBe(200);
});

test('a forgotten password can be reset by email', async ({ page }) => {
  const who = await member('forgot');
  await page.goto('/forgot-password');
  await page.getByLabel('Email', { exact: true }).fill(who.email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  const link = await mailLink(who.email, /reset/i);
  await page.goto(link);
  await page.getByLabel('New password').fill('a different long password');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(who.email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('That email and password do not match.')).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(who.email);
  await page.getByLabel('Password').fill('a different long password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.context().clearCookies();
  await page.goto(link); // used links are dead
  await expect(page).toHaveURL(/link=expired/);
});

test('changing the email needs a yes from both inboxes', async ({ page }) => {
  const who = await member('email');
  const next = `new-${who.email}`;
  await login(page, who);
  await page.goto('/dashboard/settings');
  await page.getByLabel('Email', { exact: true }).fill(next);
  await page.getByRole('button', { name: 'Change email' }).click();
  await expect(page.getByText('Check both your old and your new inbox')).toBeVisible();
  await page.goto(await mailLink(who.email, /new email/i));
  await page.goto(await mailLink(next, /new email/i));
  await page.goto('/dashboard/settings');
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(next);
});

test('deleting an account removes the site, the files and the login', async ({ page }) => {
  const who = await member('leaving');
  await login(page, who);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Live and up to date')).toBeVisible();
  await page.goto('/editor');
  await page.getByLabel('Avatar').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  const image = page.locator('[data-settings] img').first();
  await expect(image).toBeVisible();
  const file = (await image.getAttribute('src'))!;
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');
  await page.goto('/dashboard/settings');
  await page.getByLabel(/to confirm/).fill('nope');
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByText(`Type "${who.username}" to confirm.`)).toBeVisible();
  await page.getByLabel(/to confirm/).fill(who.username);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page).toHaveURL(/\/login\?deleted=1/);
  expect((await page.request.get(`/${who.username}`)).status()).toBe(404);
  expect((await page.request.get(`${file}?fresh=1`)).ok()).toBe(false);
  expect((await admin().auth.admin.getUserById(who.userId)).data.user).toBeNull();
});

test('private pages send strangers to the login and back again', async ({ page }) => {
  for (const path of ['/dashboard', '/editor', '/preview', '/claim', '/dashboard/settings']) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}`));
  }
  const who = await member('back');
  await page.getByLabel('Email', { exact: true }).fill(who.email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/settings$/);
});

test('guessing passwords is stopped, without locking out anyone else', async ({ browser }) => {
  const who = await member('guessed');
  const from = async (ip: string) => {
    const page = await (await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': ip } })).newPage();
    await page.goto('/login');
    return async (password: string) => {
      await page.getByLabel('Email', { exact: true }).fill(who.email);
      await page.getByLabel('Password').fill(password);
      const answered = page.waitForResponse((r) => r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Log in' }).click();
      await answered;
      return page;
    };
  };
  const guess = await from(`203.0.113.${1 + Math.floor(Math.random() * 250)}`);
  for (let i = 0; i < 10; i += 1) await guess(`wrong guess ${i}`);
  // Even the right one is refused now, so a guesser learns nothing.
  await expect((await guess(PASSWORD)).getByText('Too many attempts.')).toBeVisible();
  await expect(await (await from('198.51.100.7'))(PASSWORD)).toHaveURL(/\/(dashboard|editor)/);
});

test('changing the password needs the current one', async ({ page }) => {
  await login(page, await member('newpass'));
  await page.goto('/dashboard/settings');
  await page.getByLabel('Current password').fill('not the current one');
  await page.getByLabel('New password').fill('another long password');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('That is not your current password.')).toBeVisible();
  await page.getByLabel('Current password').fill(PASSWORD);
  await page.getByLabel('New password').fill('another long password');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Your password is changed.')).toBeVisible();
});
