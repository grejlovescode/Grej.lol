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
  for (const [name, file] of [['Windows', 'VYNE-Setup.exe'], ['Android', 'VYNE.apk'], ['iPhone', 'VYNE.ipa']]) {
    await expect(page.locator('#download').getByRole('link', { name: `Download for ${name}` })).toHaveAttribute('href', new RegExp(`vyne-releases.*/${file}$`));
  }
});

test('the VYNE page plays its video and sound, and leaves cleanly', async ({ page }) => {
  await page.goto('/vyne');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/One player for everything you listen to/);
  await page.getByRole('link', { name: 'Watch it play' }).click();
  await expect.poll(() => page.locator('.window video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.5);
  await page.getByRole('button', { name: 'Pause the video' }).click();
  expect(await page.locator('.window video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play the sample' }).click();
  await expect(page.getByRole('button', { name: 'Pause the sample' })).toBeVisible();
  await page.getByRole('slider', { name: '31 hertz' }).press('ArrowDown');
  await expect(page.getByRole('slider', { name: '31 hertz' })).toHaveAttribute('aria-valuenow', '8');
  await page.getByRole('link', { name: 'GREJ', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the first screen offers every device', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/vyne');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.getByRole('button', { name: 'Other devices' }).click();
  await expect(page.locator('.grab li').last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.grab li a')).toHaveText([/Windows.*exe/, /Android.*apk/, /iPhone.*ipa/]);
  await page.keyboard.press('Escape');
  await expect(page.locator('.grab ul')).toBeHidden();
});

test('the floating player changes its look and can be dragged', async ({ page }) => {
  await page.goto('/vyne#floating');
  const player = page.locator('.float');
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(player).toHaveClass(/is-record/);
  await player.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700); // it grows into its new shape
  const from = (await player.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x - 200, from.y - 60, { steps: 6 });
  await page.mouse.up();
  expect((await player.boundingBox())!.x).toBeLessThan(from.x - 200);
  const song = await player.locator('b').textContent();
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(player.locator('b')).not.toHaveText(song!);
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
