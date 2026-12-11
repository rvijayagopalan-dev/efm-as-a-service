import Anthropic from '@anthropic-ai/sdk';
import type { SessionClaims } from '@/lib/session';

export const MODEL = 'claude-opus-5-5';

const client = new Anthropic();

/**
 * Events sent to the browser, one JSON object per line (NDJSON):
 *   {"type":"text","text":"..."}        a chunk of markdown
 *   {"type":"done","stopReason":"..."}  generation finished; "max_tokens" means the output was cut off
 *   {"type":"error","message":"..."}    generation failed part-way
 */
export type GenerationEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; stopReason: string | null }
  | { type: 'error'; message: string };

interface GenerateOptions {
  /** Stable instructions, cached across requests. */
  system: string;
  /** Per-request prompt. */
  prompt: string;
  maxTokens: number;
  /** The incoming request, so the generation stops when the browser disconnects. */
  request: Request;
}

export function streamGeneration({ system, prompt, maxTokens, request }: GenerateOptions): Response {
  const encoder = new TextEncoder();
  let modelStream: ReturnType<typeof client.beta.messages.stream> | null = null;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: GenerationEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        modelStream = client.beta.messages.stream(
          {
            model: MODEL,
            max_tokens: maxTokens,
            thinking: { type: 'adaptive' },
            output_config: { effort: 'high' },
            // On a safety refusal, the API retries on Anthropic's recommended fallback model.
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
            messages: [{ role: 'user', content: prompt }],
          },
          { signal: request.signal },
        );

        for await (const event of modelStream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            send({ type: 'text', text: event.delta.text });
          }
        }
        const final = await modelStream.finalMessage();
        send({ type: 'done', stopReason: final.stop_reason });
        controller.close();
      } catch (err) {
        if (request.signal.aborted) {
          controller.close();
          return;
        }
        console.error('Generation failed', err);
        const message =
          err instanceof Anthropic.RateLimitError
            ? 'The model is busy right now. Please try again in a minute.'
            : err instanceof Anthropic.APIError
              ? `The model request failed (${err.status ?? 'network error'}). Please try again.`
              : 'Generation failed. Please try again.';
        try {
          send({ type: 'error', message });
          controller.close();
        } catch {
          // The browser has already gone.
        }
      }
    },
    cancel() {
      // The browser stopped reading (Stop button, closed tab): stop paying for tokens.
      modelStream?.abort();
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// ─── Per-user rate limit ──────────────────────────────────────────────────────
// Kept in memory, so it is per server instance: a guard against runaway use by a
// signed-in account, not a hard quota. Set GENERATION_LIMIT_PER_HOUR to change it.

const WINDOW_MS = 60 * 60 * 1000;
const usage = new Map<string, number[]>();

export function checkRateLimit(session: SessionClaims): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const limit = Number(process.env.GENERATION_LIMIT_PER_HOUR) || 30;
  const now = Date.now();
  const recent = (usage.get(session.sub) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= limit) {
    usage.set(session.sub, recent);
    return { ok: false, retryAfterSeconds: Math.ceil((recent[0] + WINDOW_MS - now) / 1000) };
  }
  recent.push(now);
  usage.set(session.sub, recent);
  return { ok: true };
}

export function jsonError(status: number, error: string, headers: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}
