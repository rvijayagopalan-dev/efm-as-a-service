import { DOMAIN_MAP } from '@/lib/prompts';
import { ACADEMY_SECTIONS, ACADEMY_SYSTEM_PROMPT, buildAcademyPrompt } from '@/lib/academy';
import { checkRateLimit, jsonError, streamGeneration } from '@/lib/generation';
import { getSession } from '@/lib/session';

export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return jsonError(401, 'Sign in to continue.');

  let body: { domainId?: unknown; sectionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Invalid request body.');
  }

  const domain = typeof body.domainId === 'string' ? DOMAIN_MAP[body.domainId] : undefined;
  if (!domain) return jsonError(400, 'Unknown architecture domain.');
  const section = ACADEMY_SECTIONS.find((s) => s.id === body.sectionId);
  if (!section) return jsonError(400, 'Unknown academy section.');

  const limit = checkRateLimit(session);
  if (!limit.ok) {
    return jsonError(429, 'Generation limit reached. Please try again later.', { 'Retry-After': String(limit.retryAfterSeconds) });
  }

  return streamGeneration({
    system: ACADEMY_SYSTEM_PROMPT,
    prompt: buildAcademyPrompt(domain, section.id),
    maxTokens: 32000,
    request,
  });
}
