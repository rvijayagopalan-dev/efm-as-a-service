export const dynamic = 'force-dynamic';

export function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const headers = { 'Cache-Control': 'no-store' };
  if (!clientId) {
    return Response.json({ error: 'Google sign-in is not configured.' }, { status: 503, headers });
  }
  return Response.json({ clientId }, { headers });
}
