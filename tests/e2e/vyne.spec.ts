import { expect, test } from './helpers';

test('the opening plays once, can be skipped, and then offers the downloads', async ({ page }) => {
  await page.goto('/vyne');
  await expect(page.locator('.opening')).toBeVisible();
  await expect(page.locator('.opening')).toBeHidden(); // by itself
  await page.reload();
  await expect(page.locator('.opening')).toBeHidden({ timeout: 500 });
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('.opening')).toBeHidden({ timeout: 500 });
  await expect(page.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', /vyne-releases.*\.exe$/);
  await expect(page.getByRole('link', { name: 'Download for Android' })).toHaveAttribute('href', /vyne-releases.*\.apk$/);
});

test('the VYNE page plays its video and sound, and leaves cleanly', async ({ page }) => {
  await page.goto('/vyne');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/One player for everything you listen to/);
  await page.getByRole('link', { name: 'Watch it play' }).click();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.5);
  await page.getByRole('button', { name: 'Pause the video' }).click();
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play the sample' }).click();
  await expect(page.getByRole('button', { name: 'Pause the sample' })).toBeVisible();
  await page.getByRole('slider', { name: '31 hertz' }).press('ArrowDown');
  await expect(page.getByRole('slider', { name: '31 hertz' })).toHaveAttribute('aria-valuenow', '8');
  await page.getByRole('link', { name: 'GREJ', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the wheel glides, and never fights a link', async ({ page }) => {
  await page.goto('/vyne');
  await page.keyboard.press('Escape');
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(60);
  const early = await page.evaluate(() => scrollY);
  expect(early).toBeLessThan(500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(600);
  await page.mouse.wheel(0, 600);
  await page.getByRole('link', { name: 'Get VYNE' }).first().click();
  await expect(page.getByRole('heading', { name: 'Get VYNE' })).toBeInViewport();
});

test('the VYNE page is complete with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/vyne');
  await expect(page.getByRole('heading', { name: 'VYNE puts it in one place' })).toBeVisible();
  await expect(page.getByText('Your music is everywhere')).toBeHidden();
  await expect(page.locator('.opening')).toBeHidden();
  await expect(page.locator('.moving')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play the video' })).toBeVisible();
});
