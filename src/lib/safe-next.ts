/** Only ever redirect within this site: "//evil.com" and "/\evil.com" are not paths. */
export function safeNext(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !/^\/(?![/\\])/.test(value)) return fallback;
  try {
    const url = new URL(value, 'http://internal');
    return url.origin === 'http://internal' ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
