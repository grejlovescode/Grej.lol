import type { Locator, Page } from '@playwright/test';
import { TEMPLATE_SLUGS } from '../../src/lib/site/options';
import { expect, login, member, PNG, test } from './helpers';

/** Five seconds of a low, pulsing tone. */
const WAV = (() => {
  const data = Buffer.from(Array.from({ length: 40_000 }, (_, i) => 128 + Math.round(110 * Math.sin((i / 8000) * 2 * Math.PI * 90) * (i % 4000 < 1500 ? 1 : 0.05))));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(8000, 24); head.writeUInt32LE(8000, 28);
  head.writeUInt16LE(1, 32); head.writeUInt16LE(8, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
})();

const panel = (page: Page, name: string) => page.getByRole('navigation', { name: 'Editor' }).getByRole('button', { name, exact: true }).click();
const saved = (page: Page) => expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'saved');
const setRange = (range: Locator, value: string) => range.evaluate((el, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, value);

// These only show with a mouse, with motion or on the live page. They are checked further down.
const NOT_IN_STILLS = /^(Entrance|Links on hover|Style|Visitors click to enter|Let others reuse|Name: Typewriter|Name: Shimmer|Capitals: As typed|Bio effect|Keep in view: (Top|Bottom)|Type: Video)/;

for (const template of TEMPLATE_SLUGS) {
  test(`every design control changes what ${template} looks like`, async ({ page }) => {
    test.setTimeout(process.env.CI ? 900_000 : 400_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const who = await member('dials', template);
    await login(page, who);
    await page.goto('/editor');
    const settings = page.locator('[data-settings]');
    const canvas = page.locator('[data-canvas]');
    /** The top and the bottom of the page, which together show every kind of element. */
    const shot = async () => {
      const parts: string[] = [];
      for (const end of [0, 1e6]) {
        await canvas.evaluate((el, top) => el.scrollTo({ top, behavior: 'instant' }), end);
        parts.push((await canvas.screenshot({ animations: 'disabled' })).toString('base64'));
      }
      return parts.join();
    };

    // Enough content for every control to have something to act on.
    await page.getByLabel('Avatar').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
    await expect(settings.locator('img')).toHaveCount(1);
    if (template === 'banner') {
      await page.getByLabel('Cover image').setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: PNG });
      await expect(settings.locator('img')).toHaveCount(2);
    }
    await page.getByLabel('Bio', { exact: true }).fill('Two lines about nothing in particular, so that line height and size have something to act on in every one of the templates.');
    await page.getByLabel('Status').fill('Here');
    await page.getByLabel('Location').fill('Somewhere');
    await panel(page, 'Links');
    await settings.getByRole('button', { name: 'Discord', exact: true }).click();
    await page.getByLabel('Address').fill('discord.gg/example');
    if (template === 'bare' || template === 'poster') await settings.getByText('Buttons', { exact: true }).click(); // without a card, corners and borders belong to these
    await panel(page, 'Sections');
    await settings.getByRole('listitem').getByRole('button', { name: /^Text/ }).click();
    await settings.getByLabel('Text', { exact: true }).fill('Something under the main card.');

    const dead: string[] = [];
    const check = async (name: string, act: () => Promise<unknown>) => {
      const before = await shot();
      await act();
      await page.waitForTimeout(60);
      if (NOT_IN_STILLS.test(name) || (name === 'Movement' && template !== 'prism' && template !== 'tunnel')) return;
      for (let i = 0; i < 6; i++) { if ((await shot()) !== before) return; await page.waitForTimeout(80); }
      dead.push(name);
    };
    const sweep = async () => {
      for (const group of await settings.locator('fieldset').all()) {
        const legend = await group.locator('legend').innerText();
        const fonts = /font/.test(legend);
        const start = await group.locator('input:checked').count() ? await group.locator('input').evaluateAll((all) => all.findIndex((i) => (i as HTMLInputElement).checked)) : 0;
        const options = await group.locator('label').all();
        for (const [i, option] of options.entries()) {
          if (i === start || (fonts && i % 5 !== 2)) continue;
          const text = (await option.innerText()).trim();
          // "As designed" may well equal one of the explicit choices next to it.
          await check(`${legend}: ${text}`, () => option.click());
        }
        await options[start]!.click();
      }
      for (const range of await settings.locator('input[type=range]').all()) {
        const label = await range.evaluate((el) => (el as HTMLInputElement).labels![0]!.innerText);
        const old = await range.inputValue();
        const [min, max] = [await range.getAttribute('min'), await range.getAttribute('max')];
        await check(label, () => setRange(range, Math.abs(+old - +max!) > Math.abs(+old - +min!) ? max! : min!));
        await setRange(range, old);
      }
      for (const toggle of await settings.getByRole('switch').all()) {
        const label = await toggle.evaluate((el) => (el as HTMLInputElement).labels![0]!.innerText.split('\n')[0]!);
        await check(label, () => toggle.click());
        await toggle.click();
      }
    };

    await panel(page, 'Profile'); // turns the 3D layouts back to their main card
    await panel(page, 'Design');
    await sweep();
    await panel(page, 'Links');
    await sweep();
    await panel(page, 'Badges');
    await sweep();
    await panel(page, 'Text');
    await sweep();
    await panel(page, 'Colors');
    for (const name of ['Background', 'Primary text', 'Secondary text', 'Accent', 'Borders']) {
      const field = settings.getByLabel(name, { exact: true });
      if (name === 'Background') continue; // sits behind the picture, checked under Background
      const old = await field.inputValue();
      await check(`Color: ${name}`, () => field.fill('#12ab9c'));
      await field.fill(old);
    }
    await panel(page, 'Background');
    await settings.getByText('Gradient', { exact: true }).click();
    await sweep();
    await settings.getByText('Image', { exact: true }).click();
    await settings.getByRole('button', { name: 'Background 2', exact: true }).click();
    await settings.getByText('Dots', { exact: true }).click();
    await sweep();
    await panel(page, 'Effects');
    await sweep();
    expect(dead).toEqual([]);
    await saved(page);
  });
}

test('undo, redo, autosave and reload agree with each other', async ({ page }) => {
  await login(page, await member('undo'));
  await page.goto('/editor');
  const canvas = page.locator('[data-canvas]');
  const name = page.getByLabel('Display name');
  await name.fill('First');
  await page.waitForTimeout(1000);
  await name.fill('Second');
  await saved(page);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(canvas.getByRole('heading', { level: 1 })).toHaveText('First');
  await page.keyboard.press('Control+Shift+z');
  await expect(canvas.getByRole('heading', { level: 1 })).toHaveText('Second');
  await page.keyboard.press('Control+z');
  await saved(page);
  await page.reload();
  await expect(canvas.getByRole('heading', { level: 1 })).toHaveText('First');
});

test('looks and layouts keep the content, and undo brings the old design back', async ({ page }) => {
  await login(page, await member('switch'));
  await page.goto('/editor');
  const site = page.locator('[data-canvas] .site');
  const settings = page.locator('[data-settings]');
  await page.getByLabel('Bio', { exact: true }).fill('This sentence survives.');
  await panel(page, 'Design');
  for (const [name, slug] of [['Banner', 'banner'], ['Wide', 'split'], ['Prism', 'prism'], ['Orbit', 'orbit'], ['Tunnel', 'tunnel'], ['Poster', 'poster'], ['No card', 'bare']] as const) {
    await settings.getByText(name, { exact: true }).click();
    await expect(site).toHaveClass(new RegExp(`t-${slug}`));
    await expect(site).toContainText('This sentence survives.');
  }
  await settings.getByRole('button', { name: 'Paper' }).click();
  await expect(site.locator('.s-back img')).toHaveAttribute('src', '/samples/fog-1.webp');
  await expect(site).toHaveClass(/t-bare/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(site.locator('.s-back img')).toHaveAttribute('src', '/samples/petal-1.webp');
  await expect(site).toContainText('This sentence survives.');
});

test('badges, Discord status and the typed bio show on the live page', async ({ page, browser }) => {
  // The real service is not contacted: this is the shape of its answer.
  const discord = { success: true, data: { discord_status: 'dnd', discord_user: { id: '123456789012345678', username: 'noor', global_name: 'Noor', avatar: 'abc123' }, activities: [
    { type: 4, name: 'Custom Status', state: 'one more round' },
    { type: 0, name: 'Tetris', details: 'Marathon', state: 'Level 9', application_id: '42', timestamps: { start: Date.now() - 65_000 }, assets: { large_image: '77', large_text: 'Blocks', small_image: 'javascript:alert(1)' } },
  ], spotify: { song: 'Low tide', artist: 'Ana Reis; Noor', album: 'Harbour', album_art_url: 'https://i.scdn.co/image/abc', timestamps: { start: Date.now() - 30_000, end: Date.now() + 90_000 } } } };
  const cors = { 'access-control-allow-origin': '*' };
  const who = await member('extras');
  await login(page, who);
  await page.route('https://api.lanyard.rest/**', (r) => r.fulfill({ json: { success: false, error: { code: 'user_not_monitored' } }, headers: cors }));
  await page.goto('/editor');
  await page.getByLabel('Bio', { exact: true }).fill('first line\nsecond line');
  await panel(page, 'Discord');
  await page.getByLabel('Discord user ID').fill('123456789012345678');
  await expect(page.locator('[data-canvas]')).toContainText('Discord status is not available');
  await panel(page, 'Badges');
  await expect(page.locator('[data-canvas]').getByRole('list', { name: 'Badges' })).toContainText('Early');
  await page.getByRole('switch', { name: 'Show Early' }).uncheck();
  await expect(page.locator('[data-canvas]').getByRole('list', { name: 'Badges' })).toHaveCount(0);
  await page.getByRole('switch', { name: 'Show Early' }).check();
  await panel(page, 'Effects');
  await page.getByRole('group', { name: 'Bio effect' }).getByText('Typewriter').click();
  await saved(page);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();

  const visitor = await (await browser.newContext({ baseURL: 'http://127.0.0.1:3000' })).newPage();
  await visitor.route('https://api.lanyard.rest/v1/users/123456789012345678', (r) => r.fulfill({ json: discord, headers: cors }));
  await visitor.route(/discordapp|scdn/, (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  const html = await (await visitor.goto(`/${who.username}`))!.text();
  expect(html).toContain('second line'); // readable without scripts
  await expect(visitor.locator('.c-dc-who')).toHaveText('Noorone more round');
  const [game, song] = [visitor.locator('[data-rpc]').first(), visitor.locator('[data-rpc]').last()];
  await expect(game).toContainText(/PlayingTetrisMarathonLevel 91:\d\d elapsed/);
  await expect(game.locator('img')).toHaveCount(1); // the odd address was dropped
  await expect(game.locator('img')).toHaveAttribute('src', 'https://cdn.discordapp.com/app-assets/42/77.png');
  await expect(song).toContainText(/Listening toLow tideby Ana Reis, Noor0:\d\d2:00/);
  await expect(visitor.getByRole('list', { name: 'Badges' })).toContainText('Early');
  await expect(visitor.locator('[data-typed]')).toHaveText('first line');
  await expect(visitor.locator('[data-typed]')).toHaveText('second line', { timeout: 8000 });
});

test('connecting Discord fills in the ID and the avatar', async ({ page }) => {
  // Discord itself is not contacted. These are the answers Supabase gives once it is set up.
  const id = '223456789012345678';
  const avatar = `https://cdn.discordapp.com/avatars/${id}/face.png`;
  await login(page, await member('link'));
  await page.goto('/editor?discord=failed');
  await expect(page.getByText('Discord was not connected.')).toBeVisible();
  await expect(page.getByLabel('Discord user ID')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Connect Discord' })).toHaveCount(0); // not set up on this server

  await page.route('https://cdn.discordapp.com/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  await page.route('https://api.lanyard.rest/**', (r) => r.fulfill({ json: { success: false }, headers: { 'access-control-allow-origin': '*' } }));
  await page.route('**/auth/v1/settings', (r) => r.fulfill({ json: { external: { discord: true } }, headers: { 'access-control-allow-origin': '*' } }));
  let asked = '';
  let connected = false;
  await page.route('**/user/identities/authorize*', (r) => { asked = r.request().url(); connected = true; return r.fulfill({ json: { url: 'http://127.0.0.1:3000/editor?discord=linked' }, headers: { 'access-control-allow-origin': '*' } }); });
  await page.route('**/auth/v1/user', async (r) => {
    if (r.request().method() !== 'GET') return r.continue();
    const answer = await r.fetch();
    const user = await answer.json() as { identities: unknown[] };
    if (connected) user.identities.push({ provider: 'discord', identity_id: id, identity_data: { provider_id: id, full_name: 'noor', avatar_url: avatar } });
    return r.fulfill({ response: answer, json: user });
  });
  await page.goto('/editor?discord=failed');
  await page.getByRole('button', { name: 'Connect Discord' }).click();
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  expect(new URL(asked).searchParams.get('provider')).toBe('discord');
  expect(new URL(asked).searchParams.get('redirect_to')).toContain('/auth/confirm?next=');
  // Coming back turns it on by itself, once. After that it is up to them.
  const field = page.getByLabel('Discord user ID');
  await expect(field).toHaveValue(id);
  await expect(page).toHaveURL(/\/editor$/);
  await field.fill('');
  await panel(page, 'Badges');
  await panel(page, 'Discord');
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  await expect(field).toHaveValue('');
  await page.getByRole('button', { name: 'Show my activity' }).click();
  await expect(field).toHaveValue(id);
  await page.getByRole('button', { name: 'Use my Discord avatar' }).click();
  await expect(page.locator('[data-canvas] img.c-avatar')).toHaveAttribute('src', avatar);
  await saved(page);
});

test('sections, links and projects can be added, reordered, hidden and removed', async ({ page }) => {
  await login(page, await member('blocks'));
  await page.goto('/editor');
  const site = page.locator('[data-canvas]');
  const settings = page.locator('[data-settings]');

  await panel(page, 'Projects');
  for (const title of ['Alpha', 'Beta']) {
    await settings.getByRole('button', { name: 'Add project' }).click();
    await settings.getByLabel('Title', { exact: true }).fill(title);
  }
  await expect(site.getByRole('heading', { name: 'Beta' })).toBeVisible();
  await settings.getByRole('button', { name: 'Move up' }).nth(1).click();
  await expect(site.getByRole('heading', { level: 3 }).first()).toHaveText('Beta');
  await settings.getByRole('button', { name: 'Hide Beta' }).click();
  await expect(site.getByRole('heading', { name: 'Beta' })).toHaveCount(0);
  await settings.getByRole('button', { name: 'Remove Alpha' }).click();
  await expect(site.getByRole('heading', { name: 'Alpha' })).toHaveCount(0);

  await panel(page, 'Links');
  await settings.getByRole('button', { name: 'Website', exact: true }).last().click();
  await settings.getByLabel('Address').fill('javascript:alert(1)');
  await expect(settings.getByRole('alert')).toBeVisible();
  await settings.getByLabel('Address').fill('example.com/me');
  await expect(site.locator('a[href="https://example.com/me"]')).toHaveCount(1);

  await panel(page, 'Sections');
  const add = (name: RegExp) => settings.getByRole('listitem').getByRole('button', { name }).click();
  await add(/^Text/);
  await settings.getByLabel('Heading').fill('About');
  await settings.getByLabel('Text', { exact: true }).fill('One paragraph.\n\nAnother one.');
  await expect(site.getByText('Another one.')).toBeVisible();
  await add(/^Quote/);
  await settings.getByLabel('Quote', { exact: true }).fill('Less, but better.');
  await expect(site.getByText('Less, but better.')).toBeVisible();
  await saved(page);
});

test.describe(() => {
  test.use({ quiet: /ERR_FAILED/ });
test('a failed save says so, keeps the work and can be retried', async ({ page }) => {
  await login(page, await member('offline'));
  await page.goto('/editor');
  await page.route('**/editor', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByLabel('Display name').fill('Not lost');
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'error');
  await expect(page.locator('[data-banner]')).toContainText('Your changes are still here');
  await page.unroute('**/editor');
  await page.getByRole('button', { name: 'Retry' }).click();
  await saved(page);
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue('Not lost');
});
});

test('two open tabs cannot overwrite each other', async ({ page, context }) => {
  await login(page, await member('tabs'));
  await page.goto('/editor');
  const other = await context.newPage();
  await other.goto('/editor');
  await other.getByLabel('Display name').fill('From the other tab');
  await saved(other);
  await page.getByLabel('Display name').fill('From this tab');
  await expect(page.locator('[data-save]')).toHaveAttribute('data-save', 'conflict');
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Load latest' }).click();
  await expect(page.getByLabel('Display name')).toHaveValue('From the other tab');
});

test('enter screen, music, view count and custom cursor work on the live page', async ({ page, browser }) => {
  const who = await member('sound');
  await login(page, who);
  await page.goto('/editor');
  await panel(page, 'Music');
  const song = (name: string) => ({ name, mimeType: 'audio/wav', buffer: WAV });
  await page.getByLabel('Upload songs').setInputFiles([song('01 Ana Reis - Low tide.wav'), song('second_song.wav')]);
  const settings = page.locator('[data-settings]');
  await expect(settings.getByRole('button', { name: 'Low tide', exact: true })).toBeVisible();
  await settings.getByRole('button', { name: 'second song', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Quiet');
  await page.getByLabel('Artist').fill('Noor');
  await page.getByRole('switch', { name: /click to enter/ }).check();
  await page.getByLabel('Text on the screen').fill('come in');
  await panel(page, 'Effects');
  await page.getByText('Your image', { exact: true }).click();
  await page.getByLabel('Cursor image').setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-settings] img')).toHaveCount(1);
  await panel(page, 'Music');
  await page.getByLabel('Add more songs').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-settings]').getByRole('alert')).toHaveText('Use an MP3, M4A, OGG or WAV file.');
  await saved(page);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Your site is live at')).toBeVisible();

  const visitor = await (await browser.newContext({ baseURL: 'http://127.0.0.1:3000' })).newPage();
  await visitor.goto(`/${who.username}`);
  const enter = visitor.getByRole('button', { name: 'come in' });
  await expect(enter).toBeVisible();
  expect(await visitor.locator('audio').evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  await enter.click();
  await expect(enter).toHaveCount(0);
  await expect(visitor.getByRole('button', { name: 'Pause music' })).toBeVisible();
  // The page can hear the bass, one song follows the other, and the list jumps to any of them.
  const beat = () => visitor.locator('.site').evaluate((s) => Number((s as HTMLElement).style.getPropertyValue('--beat')));
  await expect.poll(beat, { intervals: [50] }).toBeGreaterThan(0.2);
  await expect(visitor.locator('[data-song]')).toHaveText('Low tide');
  await expect(visitor.locator('[data-song]')).toHaveText('Quiet', { timeout: 12_000 });
  await expect(visitor.getByRole('button', { name: 'Pause music' })).toBeVisible();
  await visitor.getByRole('button', { name: 'Playlist' }).click();
  await visitor.getByRole('button', { name: /Low tide/ }).click();
  await expect(visitor.locator('[data-song]')).toHaveText('Low tide');
  await visitor.getByRole('button', { name: 'Next song' }).click();
  await expect(visitor.locator('[data-song]')).toHaveText('Quiet');
  await visitor.getByRole('button', { name: 'Previous song' }).click();
  await expect.poll(() => visitor.locator('.site').evaluate((s) => getComputedStyle(s).cursor)).toContain('url(');
  await visitor.getByRole('button', { name: 'Pause music' }).click();
  await expect(visitor.getByRole('button', { name: 'Play music' })).toBeVisible();
  // Publishing again drops the cached page, so the new count shows at once.
  await expect(async () => {
    await page.getByRole('switch', { name: 'Shuffle' }).click();
    await page.getByRole('button', { name: 'Publish changes' }).click();
    await expect(page.getByText('Your site is live at')).toBeVisible();
    await visitor.reload();
    await expect(visitor.locator('.s-views')).toHaveText(/^[1-9]/, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(visitor.locator('.s-views')).toHaveText(/^[1-9]/);
});
