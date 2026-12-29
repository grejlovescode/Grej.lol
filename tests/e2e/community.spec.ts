import { admin, expect, login, member, test } from './helpers';

const baseURL = 'http://127.0.0.1:3000';

test('explore lists, searches and filters, and owners can opt out', async ({ page }) => {
  const who = await member('findme');
  await login(page, who);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Live and up to date')).toBeVisible();
  const card = page.getByRole('main').locator(`a[href="/${who.username}"]`).first();
  await page.goto('/explore');
  await page.getByRole('searchbox').fill(who.username);
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(card).toBeVisible();
  await page.getByRole('link', { name: 'Gamer' }).click();
  await expect(page).toHaveURL(/category=gamer/);
  await expect(page.getByText('No published site matches that.')).toBeVisible();

  await page.goto('/dashboard/settings');
  await page.getByRole('switch', { name: 'List my site on Explore' }).uncheck();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.goto(`/explore?q=${who.username}`);
  await expect(page.getByText('No published site matches that.')).toBeVisible();
  expect((await page.request.get(`/${who.username}`)).status()).toBe(200);
});

test.describe(() => {
test.use({ quiet: /404.*\/(moderation|rude-)/ });
test('a visitor reports a site, and a moderator suspends it', async ({ page, browser }) => {
  const [owner, mod] = await Promise.all([member('rude'), member('mod')]);
  await login(page, owner);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Live and up to date')).toBeVisible();
  await page.goto('/moderation');
  await expect(page.getByRole('heading', { name: 'Open reports' })).toHaveCount(0);

  const visitor = await (await browser.newContext({ baseURL })).newPage();
  // Seen once, so it is cached: suspending has to clear that too.
  expect((await visitor.goto(`/${owner.username}`))!.status()).toBe(200);
  await visitor.goto(`/report?site=${owner.username}`);
  await visitor.getByLabel('Details').fill('Pretends to be someone else.');
  await visitor.getByRole('button', { name: 'Send report' }).click();
  await expect(visitor.getByText('Your report is with the moderators.')).toBeVisible();

  await admin().from('moderators').insert({ user_id: mod.userId });
  const desk = await (await browser.newContext({ baseURL })).newPage();
  await login(desk, mod);
  await desk.goto('/moderation');
  const report = desk.getByRole('listitem').filter({ hasText: owner.username }).first();
  await expect(report).toContainText('Pretends to be someone else.');
  await desk.getByLabel('Username').fill(owner.username);
  await desk.getByLabel('Action').selectOption('grant:hunter');
  await desk.getByRole('button', { name: 'Apply' }).click();
  await expect(desk.getByText('now has the Bug hunter badge.')).toBeVisible();
  await desk.getByLabel('Find people').fill(owner.username);
  await desk.getByRole('button', { name: 'Search' }).click();
  const person = desk.getByRole('list', { name: 'People' }).getByRole('listitem');
  await expect(person).toHaveCount(1);
  await person.getByRole('button', { name: 'Verify' }).click();
  await expect(person.getByRole('button', { name: 'Remove Verified' })).toBeVisible();
  await visitor.goto(`/${owner.username}`);
  await expect(visitor.getByRole('list', { name: 'Badges' })).toContainText('Bug hunter');
  await expect(visitor.getByRole('list', { name: 'Badges' })).toContainText('Verified');
  await report.getByRole('button', { name: 'Suspend site' }).click();
  await expect.poll(async () => (await visitor.goto(`/${owner.username}`))!.status()).toBe(404);
  await page.goto('/dashboard');
  await expect(page.getByText('Suspended by a moderator')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);
});
});

for (const [device, viewport] of [['a phone', { width: 360, height: 740 }], ['a laptop', { width: 1366, height: 768 }]] as const) {
  test(`no page scrolls sideways on ${device}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const who = await member('narrow');
    await login(page, who);
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByText('Live and up to date')).toBeVisible();
    for (const path of ['/', '/explore', '/report', '/dashboard', '/dashboard/settings', '/editor', '/preview', `/${who.username}`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

test.describe(() => {
  test.use({ quiet: /404/ });
  test('unknown addresses get a real 404', async ({ page }) => {
    expect((await page.goto('/nobody-lives-here'))!.status()).toBe(404);
    expect((await page.goto('/a/b/c'))!.status()).toBe(404);
  });
});
