import { OAuth2Client } from 'google-auth-library';
import { getSessionSecret, isAllowedEmail, SESSION_COOKIE, SESSION_SECONDS, signSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const googleClient = new OAuth2Client();

function json(status: number, body: unknown, extraHeaders: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });
}

export async function POST(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const secret = getSessionSecret();
  if (!clientId || !secret) return json(503, { error: 'Sign-in is not configured.' });

  // Only accept sign-in posts made from this site.
  const host = request.headers.get('host');
  let originHost = '';
  try {
    originHost = new URL(request.headers.get('origin') || '').host;
  } catch {
    return json(403, { error: 'Sign-in request origin could not be verified.' });
  }
  if (!host || originHost.toLowerCase() !== host.toLowerCase()) {
    return json(403, { error: 'Sign-in request origin could not be verified.' });
  }

  let credential: unknown;
  try {
    credential = (await request.json())?.credential;
  } catch {
    credential = undefined;
  }
  if (typeof credential !== 'string' || credential.length > 10000) {
    return json(400, { error: 'A Google credential is required.' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
    const identity = ticket.getPayload();
    if (
      !identity ||
      identity.email_verified !== true ||
      !identity.sub ||
      !identity.email ||
      identity.exp <= Math.floor(Date.now() / 1000)
    ) {
      return json(401, { error: 'This Google account could not be verified.' });
    }
    if (!isAllowedEmail(identity.email)) {
      return json(403, { error: 'This Google account does not have access to this application.' });
    }

    const cookie = await signSession(
      {
        sub: identity.sub,
        email: identity.email,
        name: identity.name || '',
        exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
      },
      secret,
    );
    return json(
      200,
      { email: identity.email, name: identity.name || '' },
      { 'Set-Cookie': `${SESSION_COOKIE}=${cookie}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}` },
    );
  } catch {
    return json(502, { error: 'Google sign-in could not be completed. Please try again.' });
  }
}
