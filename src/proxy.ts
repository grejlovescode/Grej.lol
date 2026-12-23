import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_CONTENT, isConfigured, supabaseEnv } from './lib/env';

const PRIVATE = /^\/(dashboard|editor|preview|claim|moderation)(\/|$)/;
const SIGNED_OUT_ONLY = /^\/(login|register)$/;

/** Refreshes the session cookie, and sends people to the right side of the login page. */
export async function proxy(request: NextRequest) {
  if (!isConfigured) return NextResponse.next();
  const { url, key } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      encode: COOKIE_CONTENT,
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;

  const go = (path: string, params?: Record<string, string>) => {
    const target = request.nextUrl.clone();
    target.pathname = path;
    target.search = params ? new URLSearchParams(params).toString() : '';
    const redirect = NextResponse.redirect(target);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  };
  if (!data?.claims && PRIVATE.test(pathname)) return go('/login', { next: pathname + search });
  if (data?.claims && SIGNED_OUT_ONLY.test(pathname)) return go('/dashboard');
  return response;
}

export const config = {
  // Public pages and people's sites never pass through here.
  matcher: ['/dashboard/:path*', '/editor/:path*', '/preview', '/claim', '/moderation/:path*', '/login', '/register', '/reset-password'],
};
