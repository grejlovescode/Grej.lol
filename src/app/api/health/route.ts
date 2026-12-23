import { isConfigured } from '@/lib/env';
import { publicClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** For uptime checks: 200 when the app and the database both answer. */
export async function GET() {
  if (!isConfigured) return Response.json({ app: 'ok', database: 'not configured' }, { status: 503 });
  const { error } = await publicClient().from('templates').select('slug').limit(1);
  return Response.json({ app: 'ok', database: error ? 'unreachable' : 'ok' }, { status: error ? 503 : 200 });
}
