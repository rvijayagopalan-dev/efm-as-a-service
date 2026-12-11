import type { GenerationEvent } from '@/lib/generation';

export type GenerationOutcome = 'complete' | 'truncated' | 'refused' | 'interrupted';

export interface GenerationResult {
  text: string;
  outcome: GenerationOutcome;
}

/** Turns an outcome into a message for the user, or null when the document is complete. */
export function outcomeMessage(outcome: GenerationOutcome): string | null {
  switch (outcome) {
    case 'truncated':
      return 'The document reached the maximum length and was cut off before the end. Export is still available, but later sections may be missing.';
    case 'refused':
      return 'The model declined to complete this request. Try rewording the organization context.';
    case 'interrupted':
      return 'The connection ended before the document was finished (it may have hit the server time limit). Try generating again.';
    default:
      return null;
  }
}

/**
 * Starts a generation and reads the server's NDJSON stream, calling onText with the
 * text so far. Throws on HTTP or server-side errors, including 401 (signed out).
 */
export async function runGeneration(
  url: string,
  body: unknown,
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<GenerationResult> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (res.status === 401) {
    window.location.assign(`/login?returnTo=${encodeURIComponent(window.location.pathname)}`);
    throw new Error('Your session has ended. Please sign in again.');
  }
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({ error: 'Generation failed' }));
    throw new Error(err.error || 'Generation failed');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let stopReason: string | null | undefined;

  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as GenerationEvent;
    if (event.type === 'text') {
      text += event.text;
      onText(text);
    } else if (event.type === 'done') {
      stopReason = event.stopReason;
    } else if (event.type === 'error') {
      throw new Error(event.message);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    lines.forEach(handle);
  }
  handle(buffer + decoder.decode());

  const outcome: GenerationOutcome =
    stopReason === undefined
      ? 'interrupted'
      : stopReason === 'max_tokens'
        ? 'truncated'
        : stopReason === 'refusal'
          ? 'refused'
          : 'complete';
  return { text, outcome };
}
