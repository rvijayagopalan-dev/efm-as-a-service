import { NextResponse, type NextRequest } from 'next/server';
import { getSession, getSessionSecret } from '@/lib/session';

// Every page and API route requires a signed-in Google account, except the sign-in page,
// the auth endpoints and static assets (excluded by the matcher below).
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');

  if (!getSessionSecret()) {
    return new NextResponse('Sign-in is not configured.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  if (await getSession(request)) {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  if (isApi) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('returnTo', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/((?!login|api/auth/|_next/static|_next/image|favicon\\.ico|.*\\.svg$).*)'],
};
