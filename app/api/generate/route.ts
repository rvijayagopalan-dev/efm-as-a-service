import Anthropic from '@anthropic-ai/sdk';
import { buildDomainPrompt, DOMAIN_MAP, type ContextFields } from '@/lib/prompts';

const client = new Anthropic();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { domainId, fields } = body as { domainId: string; fields: ContextFields };

    const domain = DOMAIN_MAP[domainId];
    if (!domain) {
      return new Response(JSON.stringify({ error: `Unknown domain: ${domainId}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!fields?.industry?.trim() || !fields?.objectives?.trim()) {
      return new Response(JSON.stringify({ error: 'Industry and Strategic Objectives are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const fullPrompt = buildDomainPrompt(domain, fields);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const anthropicStream = await client.messages.stream({
            model: 'claude-sonnet-4-6',
            max_tokens: 16000,
            messages: [{ role: 'user', content: fullPrompt }],
            system:
              'You are a World-Class Enterprise Architecture Office. Produce comprehensive, structured, actionable outputs with clear headings, tables, maturity models, roadmaps, and governance artifacts. Use markdown formatting throughout. Be specific to the industry and organization context provided.',
          });

          for await (const chunk of anthropicStream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Generation failed';
          controller.enqueue(encoder.encode(`\n\n**Error:** ${msg}`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
