import { SESSION_COOKIE } from '@/lib/session';

export function POST() {
  return new Response(null, {
    status: 204,
    headers: {
      'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      'Cache-Control': 'no-store',
    },
  });
}
