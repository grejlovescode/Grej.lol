import { askBot } from '@/lib/bot';
import { ownBot } from '@/lib/env';
import { allow, clientIp } from '@/lib/rate-limit';

const FRESH = 5_000;
type Answer = Awaited<ReturnType<typeof askBot>>;
// A busy page asks the bot once every few seconds, not once per visitor.
const recent = new Map<string, { at: number; answer: Promise<Answer> }>();

/** What someone is doing on Discord, passed on from our own bot. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ownBot || !/^\d{15,20}$/.test(id)) return Response.json({ success: false }, { status: 404 });
  // A page asks four times a minute. This leaves room for many tabs and shared connections.
  if (!allow(`presence:${clientIp(request.headers)}`, 240, 60_000)) return Response.json({ success: false }, { status: 429 });
  let known = recent.get(id);
  if (!known || Date.now() - known.at > FRESH) {
    if (recent.size > 1000) recent.clear();
    known = { at: Date.now(), answer: askBot(`/v1/users/${id}`) };
    recent.set(id, known);
  }
  const headers = { 'cache-control': 'no-store', 'content-type': 'application/json' };
  try {
    const { status, body } = await known.answer;
    return new Response(body, { status: [200, 404].includes(status) ? status : 502, headers });
  } catch {
    return Response.json({ success: false }, { status: 502, headers });
  }
}
