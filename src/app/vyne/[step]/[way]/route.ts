const STEPS = ['with', 'back'];
const WAYS = ['google', 'discord'];

const say = (text: string, status: number) => new Response(text, { status, headers: { 'Cache-Control': 'no-store' } });

/** VYNE's login with Google or Discord passes through here, so people only see this site. None of their cookies go along. */
export async function GET(request: Request, { params }: { params: Promise<{ step: string; way: string }> }) {
  const { step, way } = await params;
  const server = process.env.VYNE_ACCOUNTS_URL;
  if (!server || !STEPS.includes(step) || !WAYS.includes(way)) return say('Nothing here.', 404);
  try {
    const answer = await fetch(`${server}/${step}/${way}${new URL(request.url).search}`, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(20000) });
    const to = answer.headers.get('location');
    if (to) return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
    return say((await answer.json()).error, answer.status);
  } catch {
    return say('VYNE’s login is not answering. Try again in a moment.', 502);
  }
}
