import 'server-only';

/**
 * Small in-memory limiter for the two anonymous endpoints (tracking, reports).
 * Per process: enough for one self-hosted server. The database has its own caps.
 */
const hits = new Map<string, { count: number; reset: number }>();

export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

/** Needs a reverse proxy that sets X-Forwarded-For (docs/DEPLOYMENT.md). Never stored. */
export const clientIp = (h: Headers) => h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
