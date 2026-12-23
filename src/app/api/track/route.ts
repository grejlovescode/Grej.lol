import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { allow, clientIp } from '@/lib/rate-limit';
import { publicClient } from '@/lib/supabase/server';
import { usernameSchema } from '@/lib/username';

const body = z.object({ username: usernameSchema, event: z.enum(['view', 'link_click', 'project_click']), target: z.string().max(120).default('') });

// Thrown away daily and never stored, so a visitor cannot be identified later or followed across days.
let salt = { day: '', value: '' };
function visitorHash(ip: string, agent: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (salt.day !== day) salt = { day, value: randomBytes(32).toString('hex') };
  return createHash('sha256').update(`${salt.value}|${ip}|${agent}`).digest('hex').slice(0, 32);
}

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget/i;

export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  const agent = request.headers.get('user-agent') ?? '';
  const ip = clientIp(request.headers);
  if (!agent || (BOTS.test(agent) && !process.env.COUNT_BOTS) || !allow(`track:${ip}`, 60, 60_000)) return done;
  const text = await request.text();
  if (text.length > 1000) return done;
  let json: unknown;
  try { json = JSON.parse(text); } catch { return new Response(null, { status: 400 }); }
  const parsed = body.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });
  const { username, event, target } = parsed.data;
  const { error } = await publicClient().rpc('track_event', { p_username: username, p_event: event, p_target: target, p_visitor: visitorHash(ip, agent) });
  if (error) console.error('[track]', error.code, error.message);
  return done;
}
