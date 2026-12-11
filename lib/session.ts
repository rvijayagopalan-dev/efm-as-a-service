// Signed session cookie shared by the proxy and the API routes.
// Uses Web Crypto only, so it runs in both the proxy and Node.js route handlers.

export const SESSION_COOKIE = 'efm_session';
export const SESSION_SECONDS = 60 * 60 * 8;

export interface SessionClaims {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

// Optional comma-separated allowlist. When WORKSPACE_ALLOWED_EMAILS is empty or unset,
// any Google account with a verified email may sign in.
export function isAllowedEmail(email: string): boolean {
  const list = (process.env.WORKSPACE_ALLOWED_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.length === 0 || list.includes(String(email).toLowerCase());
}

export function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - (normalized.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signSession(claims: SessionClaims, secret: string): Promise<string> {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySession(cookie: string | undefined, secret: string): Promise<SessionClaims | null> {
  if (!cookie) return null;
  const separator = cookie.lastIndexOf('.');
  if (separator <= 0) return null;
  const payload = cookie.slice(0, separator);
  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      fromBase64Url(cookie.slice(separator + 1)) as Uint8Array<ArrayBuffer>,
      new TextEncoder().encode(payload),
    );
    if (!valid) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as SessionClaims;
    if (
      typeof claims.sub !== 'string' ||
      typeof claims.email !== 'string' ||
      typeof claims.exp !== 'number' ||
      claims.exp <= Math.floor(Date.now() / 1000) ||
      !isAllowedEmail(claims.email)
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

/** Reads and verifies the session cookie from a request. Returns null when absent or invalid. */
export async function getSession(request: Request): Promise<SessionClaims | null> {
  const secret = getSessionSecret();
  if (!secret) return null;
  const cookies = request.headers.get('cookie') || '';
  const pair = cookies
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`));
  return verifySession(pair?.slice(SESSION_COOKIE.length + 1), secret);
}
