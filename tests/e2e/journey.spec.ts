import { expect, mailLink, PASSWORD, test, unique } from './helpers';

test('someone registers, claims a username, customizes the card and publishes', async ({ page, browser }) => {
  const username = unique('noor');
  const email = `${username}@example.com`;

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText(/your space.\s*your identity.\s*your internet./i);
  await page.getByLabel('Choose a username').first().fill(username);
  await page.getByRole('button', { name: 'Create your space' }).first().click();

  await expect(page).toHaveURL(new RegExp(`/register\\?username=${username}`));
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  await page.goto(await mailLink(email, /confirm/i));
  await expect(page).toHaveURL(/\/claim/);
  await expect(page.getByLabel('Username', { exact: true })).toHaveValue(username);
  await expect(page.getByText('This one is yours if you want it.')).toBeVisible();
  await page.getByLabel('Name on your card').fill('Noor Example');
  await page.getByRole('button', { name: 'Claim and customize' }).click();

  await expect(page).toHaveURL(/\/editor/);
  const canvas = page.locator('[data-canvas]');
  await page.getByLabel('Bio', { exact: true }).fill('I write quiet songs.');
  await expect(canvas).toContainText('I write quiet songs.');
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');

  // Private until published.
  const visitor = await (await browser.newContext({ baseURL: 'http://127.0.0.1:3000' })).newPage();
  expect((await visitor.goto(`/${username}`))!.status()).toBe(404);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();
  expect((await visitor.goto(`/${username}`))!.status()).toBe(200);
  await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('Noor Example');
  await expect(visitor).toHaveTitle(/Noor Example/);
  const html = await visitor.content();
  expect(html).not.toContain(email);

  // Later edits stay private until they are published too.
  await page.getByLabel('Bio', { exact: true }).fill('Only a draft.');
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');
  await visitor.reload();
  await expect(visitor.getByText('I write quiet songs.')).toBeVisible();
  await page.getByRole('button', { name: 'Publish changes' }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText('Only a draft.')).toBeVisible();

  // The preview image is a real picture.
  const og = await visitor.locator('meta[property="og:image"]').getAttribute('content');
  const image = await visitor.request.get(og!);
  expect(image.headers()['content-type']).toBe('image/png');

  await page.goto('/dashboard');
  await expect(page.getByText('Live and up to date')).toBeVisible();
  await expect(page.getByText(/[1-9]\d* views? and/)).toBeVisible();
  await page.getByRole('button', { name: 'Unpublish' }).click();
  await expect(page.getByText('Not published. Only you can see it.')).toBeVisible();
  expect((await visitor.goto(`/${username}`))!.status()).toBe(404);
});
