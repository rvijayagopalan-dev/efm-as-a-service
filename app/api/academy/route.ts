import Anthropic from '@anthropic-ai/sdk';
import { DOMAIN_MAP } from '@/lib/prompts';
import { ACADEMY_SECTIONS, buildAcademyPrompt } from '@/lib/academy';

const client = new Anthropic();

export async function POST(request: Request) {
  try {
    const { domainId, sectionId } = await request.json();

    const domain = DOMAIN_MAP[domainId];
    if (!domain) {
      return new Response(JSON.stringify({ error: `Unknown domain: ${domainId}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const section = ACADEMY_SECTIONS.find((s) => s.id === sectionId);
    if (!section) {
      return new Response(JSON.stringify({ error: `Unknown section: ${sectionId}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const prompt = buildAcademyPrompt(domain.name, sectionId);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const anthropicStream = await client.messages.stream({
            model: 'claude-sonnet-4-6',
            max_tokens: 8000,
            system: `You are a World-Class Enterprise Architecture expert and ${domain.name} specialist with deep academic and practitioner knowledge. Produce comprehensive, well-structured content using markdown. Include tables, structured lists, specific examples, and real-world references. Be precise, authoritative, and thorough.`,
            messages: [{ role: 'user', content: prompt }],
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
