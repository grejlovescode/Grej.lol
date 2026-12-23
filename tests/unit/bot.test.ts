import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
const load = async (url: string) => { vi.stubEnv('NEXT_PUBLIC_PRESENCE_URL', url); return (await import('@/lib/bot')).askBot; };

it('never sends a Discord login over an open connection', async () => {
  await expect((await load('http://bot.example.com:2126'))('/v1/connect', 'yes')).rejects.toThrow('HTTPS');
});

it('passes on what the bot said', async () => {
  const seen: unknown[] = [];
  const bot = createServer((q, r) => { seen.push([q.method, q.url, q.headers.authorization]); r.statusCode = 404; r.end('{}'); });
  await new Promise<void>((done) => { bot.listen(0, '127.0.0.1', done); });
  const ask = await load(`http://127.0.0.1:${(bot.address() as AddressInfo).port}`);
  expect(await ask('/v1/users/1')).toEqual({ status: 404, body: '{}' });
  await ask('/v1/connect', 'yes');
  bot.close();
  expect(seen).toEqual([['GET', '/v1/users/1', undefined], ['POST', '/v1/connect', 'Bearer yes']]);
});
