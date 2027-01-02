import { afterEach, expect, test, vi } from 'vitest';
import { GET } from '@/app/vyne/[step]/[way]/route';

const go = (step: string, way: string) => GET(new Request(`https://grej.lol/vyne/${step}/${way}?a=1`, { headers: { cookie: 'session=x' } }), { params: Promise.resolve({ step, way }) });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test('the VYNE login is passed on without cookies, and nothing else is', async () => {
  vi.stubEnv('VYNE_ACCOUNTS_URL', 'https://accounts.test');
  const server = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:5000/?code=c' } }));
  vi.stubGlobal('fetch', server);
  const answer = await go('back', 'google');
  expect([answer.status, answer.headers.get('location')]).toEqual([302, 'http://127.0.0.1:5000/?code=c']);
  expect(server.mock.calls[0]![0]).toBe('https://accounts.test/back/google?a=1');
  expect(server.mock.calls[0]![1].headers).toBeUndefined();
  expect((await go('remove', 'google')).status).toBe(404);
  expect((await go('with', 'else')).status).toBe(404);
  expect(server).toHaveBeenCalledTimes(1);
  server.mockResolvedValueOnce(Response.json({ error: 'Too late.' }, { status: 400 }));
  const no = await go('with', 'discord');
  expect([no.status, await no.text()]).toEqual([400, 'Too late.']);
});
