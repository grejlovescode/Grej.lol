import { askBot } from '@/lib/bot';
import { ownBot } from '@/lib/env';

const FRESH = 5_000;
type Answer = Awaited<ReturnType<typeof askBot>>;
// A busy page asks the bot once every few seconds, not once per visitor.
const recent = new Map<string, { at: number; answer: Promise<Answer> }>();

/** What someone is doing on Discord, passed on from our own bot. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ownBot || !/^\d{15,20}$/.test(id)) return Response.json({ success: false }, { status: 404 });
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
