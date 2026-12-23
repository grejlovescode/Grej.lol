/** What every server action returns. `error` is written for the person reading it. */
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string; code?: string };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: string, code?: string): { ok: false; error: string; code?: string } => ({ ok: false, error, code });

/** Database errors raised by our own functions (GRxxx) are safe to show. Everything else is logged and hidden. */
export function dbError(error: { code?: string; message: string }, action: string) {
  if (error.code?.startsWith('GR')) return fail(error.message, error.code);
  if (error.code === '23505') return fail('That is already taken.', error.code);
  console.error(`[${action}]`, error.code, error.message);
  return fail('Something went wrong on our side. Try again in a moment.', error.code);
}
