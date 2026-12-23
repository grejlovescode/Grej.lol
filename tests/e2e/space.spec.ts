import { readdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { admin, expect, login, member, PASSWORD, PNG, test, unique } from './helpers';

// Any real font will do. The build has some.
const MEDIA = '.next/static/media';
const FONT = readFileSync(`${MEDIA}/${readdirSync(MEDIA).find((f) => f.endsWith('.woff2'))}`);
const panel = (page: Page, name: string) => page.getByRole('navigation', { name: 'Editor' }).getByRole('button', { name, exact: true }).click();
const publish = async (page: Page) => {
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();
};

test('an uploaded font is worn by the live page, and a fake one is refused', async ({ page }) => {
  const who = await member('letters');
  await login(page, who);
  await page.goto('/editor');
  await panel(page, 'Text');
  const settings = page.locator('[data-settings]');
  await page.getByLabel('Upload a font').setInputFiles({ name: 'evil.ttf', mimeType: 'font/ttf', buffer: Buffer.from('<script>alert(1)</script>') });
  await expect(settings.getByRole('alert')).toHaveText('Use a WOFF2, WOFF, TTF or OTF font.');
  await page.getByLabel('Upload a font').setInputFiles({ name: 'broken.woff2', mimeType: 'font/woff2', buffer: Buffer.from('wOF2 and then nothing') });
  await expect(settings.getByRole('alert')).toHaveText('That font file is damaged, or not a font.');
  await page.getByLabel('Upload a font').setInputFiles({ name: 'My_Own-Letters.woff2', mimeType: '', buffer: FONT });
  await expect(settings.getByRole('button', { name: 'Remove My Own Letters' })).toBeVisible();
  await publish(page);
  await page.goto(`/${who.username}`);
  const family = await page.getByRole('heading', { level: 1 }).evaluate((h) => getComputedStyle(h).fontFamily.split(',')[0]!);
  expect(family).toMatch(/^"?custom-/);
  await expect.poll(() => page.evaluate((f) => [...document.fonts].some((x) => f.includes(x.family.replace(/"/g, '')) && x.status === 'loaded'), family)).toBe(true);
});

test('pictures take turns, and every 3D world draws something of its own', async ({ page }) => {
  const who = await member('worlds');
  await login(page, who);
  await page.goto('/editor');
  await panel(page, 'Background');
  const settings = page.locator('[data-settings]');
  await page.getByLabel('Add pictures').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.png', mimeType: 'image/png', buffer: PNG }]);
  await expect(settings.getByRole('button', { name: 'Remove picture' })).toHaveCount(2);
  await settings.getByLabel('Time per picture').fill('3');
  await publish(page);
  const visitor = await page.context().newPage();
  await visitor.goto(`/${who.username}`);
  const shown = visitor.locator('.s-back img[data-show]');
  const first = await shown.getAttribute('src');
  await expect(shown).not.toHaveAttribute('src', first!, { timeout: 8000 });

  await settings.getByText('3D world', { exact: true }).click();
  const seen = new Set<string>();
  for (const world of ['Mercury', 'Hall', 'Tide', 'Vortex', 'Shards', 'Silk']) {
    await settings.getByRole('button', { name: world, exact: true }).click();
    await expect(page.locator(`[data-canvas] canvas[data-world="${world.toLowerCase()}"]`)).toHaveCount(1);
    const thumb = settings.getByRole('button', { name: world, exact: true }).locator('canvas');
    await expect.poll(() => thumb.evaluate((c: HTMLCanvasElement) => new Set(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data).size)).toBeGreaterThan(20);
    seen.add(await thumb.evaluate((c: HTMLCanvasElement) => c.toDataURL()));
  }
  expect(seen.size).toBe(6);
});

test('a prism turns by button, by drag and by keyboard, and only its front can be used', async ({ page }) => {
  const who = await member('prism', 'prism');
  await login(page, who);
  await page.goto('/editor');
  await panel(page, 'Sections');
  const settings = page.locator('[data-settings]');
  await settings.getByRole('listitem').getByRole('button', { name: /^Text/ }).click();
  await settings.getByLabel('Heading').fill('About');
  await settings.getByLabel('Text', { exact: true }).fill('The other side.');
  await expect(page.locator('[data-canvas] .c-face[data-near="0"]')).toContainText('The other side.'); // turned to what is being edited
  await publish(page);
  await page.goto(`/${who.username}`);
  const front = page.locator('.c-face[data-near="0"]');
  await expect(front).toContainText('prism');
  await expect(page.locator('.c-face:not([inert])')).toHaveCount(1);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(front).toContainText('The other side.');
  await page.getByRole('button', { name: 'Next', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(front).toContainText('prism');
  const box = (await page.locator('.c-scene').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(front).toContainText('The other side.');
});

test('a design made on the front page becomes the first page', async ({ page }) => {
  const email = `${unique('look')}@example.com`;
  await admin().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  await page.goto('/');
  // Reaching a scene with the keyboard scrolls to it.
  const take = page.locator('#tunnel').getByRole('link', { name: 'Start with this one' });
  await expect(async () => {
    await take.blur();
    await take.focus();
    await expect(page.locator('#tunnel')).toHaveAttribute('data-visible', 'true', { timeout: 1500 });
  }).toPass();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/register');
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL('**/claim');
  await expect(page.getByText('Starting from the design you picked.')).toBeVisible();
  await page.getByLabel('Username').fill(unique('look'));
  await page.getByRole('button', { name: 'Claim and customize' }).click();
  await page.waitForURL('**/editor');
  await expect(page.locator('[data-canvas] .site')).toHaveClass(/t-tunnel/);
  await expect(page.locator('[data-canvas] canvas[data-world="tide"]')).toHaveCount(1);
});

test('visitors can take a design, never what is on it, and only if the owner allows it', async ({ page }) => {
  const who = await member('remix');
  await login(page, who);
  await page.goto('/editor');
  await page.getByLabel('Avatar').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-settings] img')).toHaveCount(1);
  await panel(page, 'Background');
  await page.getByLabel('Your image').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-canvas] .s-back img')).toHaveAttribute('src', /^http/);
  await publish(page);
  await page.goto(`/${who.username}`);
  await page.getByRole('link', { name: 'Make one like this' }).click();
  await page.waitForURL((u) => !u.pathname.includes(who.username));
  const look = await page.evaluate(() => localStorage.getItem('grej-look'));
  expect(look).toContain('"template":"card"');
  expect(look).not.toContain('http');

  await page.goto('/editor');
  await panel(page, 'Design');
  await expect(page.getByRole('heading', { name: 'Design you picked up' })).toBeVisible();
  await page.getByRole('switch', { name: /Let others reuse/ }).uncheck();
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');
  await page.getByRole('button', { name: 'Publish changes' }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();
  await page.goto(`/${who.username}`);
  await expect(page.getByRole('link', { name: 'Report' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make one like this' })).toHaveCount(0);
});

test('a video plays behind the page, and one that would fail for others is refused', async ({ page, browser }) => {
  const who = await member('film');
  await login(page, who);
  await page.goto('/editor');
  await panel(page, 'Background');
  const settings = page.locator('[data-settings]');
  await settings.getByText('Video', { exact: true }).click();
  const field = settings.getByLabel('Video', { exact: true }).and(page.locator('input[type=file]'));
  const clip = readFileSync('tests/e2e/clip.webm');
  const phone = Buffer.concat([Buffer.from('\0\0\0\u0014ftypqt  '), Buffer.from('stsd'), Buffer.alloc(12), Buffer.from('hvc1')]);
  for (const [name, buffer, says] of [
    ['page.mp4', Buffer.from('<script>alert(1)</script>'), 'Use an MP4, MOV or WebM video.'],
    ['long.webm', Buffer.concat([clip, Buffer.alloc(10 * 1024 * 1024)]), 'That video is over 10 MB.'],
    ['IMG_1.MOV', phone, 'That video is in HEVC'],
    ['cut.webm', clip.subarray(0, 60), 'That video could not be played.'],
  ] as const) {
    await field.setInputFiles({ name, mimeType: 'video/mp4', buffer });
    await expect(settings.getByRole('alert')).toContainText(says, { timeout: 15_000 });
  }
  await field.setInputFiles({ name: 'loop.mov', mimeType: 'video/quicktime', buffer: clip });
  await expect(settings.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('[data-canvas] .s-back video')).toHaveAttribute('src', /\.webm$/);
  await publish(page);

  for (const [reducedMotion, moves] of [['no-preference', true], ['reduce', false]] as const) {
    const visitor = await (await browser.newContext({ reducedMotion })).newPage();
    await visitor.goto(`/${who.username}`);
    const film = visitor.locator('.s-back video');
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => (v.readyState > 1 && v.muted ? !v.paused : null))).toBe(moves);
    await visitor.context().close();
  }
});
