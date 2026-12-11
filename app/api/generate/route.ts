import { buildDomainPrompt, DOMAIN_MAP, FIELD_LIMITS, GENERATE_SYSTEM_PROMPT, type ContextFields } from '@/lib/prompts';
import { checkRateLimit, jsonError, streamGeneration } from '@/lib/generation';
import { getSession } from '@/lib/session';

// Full foundation models are long. 300 s is the most the Vercel Hobby plan allows;
// on Pro, raise this to 800 so the longest documents can finish.
export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return jsonError(401, 'Sign in to continue.');

  let body: { domainId?: unknown; fields?: Partial<Record<keyof ContextFields, unknown>> };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Invalid request body.');
  }

  const domain = typeof body.domainId === 'string' ? DOMAIN_MAP[body.domainId] : undefined;
  if (!domain) return jsonError(400, 'Unknown architecture domain.');

  const fields = {} as ContextFields;
  for (const key of Object.keys(FIELD_LIMITS) as (keyof ContextFields)[]) {
    const value = body.fields?.[key];
    const text = typeof value === 'string' ? value.trim() : '';
    if (text.length > FIELD_LIMITS[key]) {
      return jsonError(400, `${key} must be ${FIELD_LIMITS[key]} characters or fewer.`);
    }
    fields[key] = text;
  }
  if (!fields.industry || !fields.objectives) {
    return jsonError(400, 'Industry and Strategic Objectives are required.');
  }

  const limit = checkRateLimit(session);
  if (!limit.ok) {
    return jsonError(429, 'Generation limit reached. Please try again later.', { 'Retry-After': String(limit.retryAfterSeconds) });
  }

  return streamGeneration({
    system: GENERATE_SYSTEM_PROMPT,
    prompt: buildDomainPrompt(domain, fields),
    maxTokens: 64000,
    request,
  });
}
