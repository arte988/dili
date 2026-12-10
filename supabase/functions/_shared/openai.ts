const apiKey = Deno.env.get('OPENAI_API_KEY');
const chatModel = Deno.env.get('OPENAI_CHAT_MODEL') ?? 'gpt-4o-mini';
const embeddingModel = Deno.env.get('OPENAI_EMBEDDING_MODEL') ?? 'text-embedding-3-small';

async function fetchWithTimeout(url: string, init: RequestInit, ms = 25_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try { return await fetch(url, { ...init, signal: controller.signal }); }
  finally { clearTimeout(timer); }
}

export async function chatJSON(system: string, user: string, timeoutMs = 25_000): Promise<Record<string, unknown> | null> {
  if (!apiKey) return null;
  try {
    const response = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: chatModel, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
    }, timeoutMs);
    if (!response.ok) { console.error('OpenAI chat error', response.status, await response.text()); return null; }
    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    return content ? JSON.parse(content) as Record<string, unknown> : null;
  } catch (error) { console.error('OpenAI chat failed', error); return null; }
}

export async function embed(input: string, timeoutMs = 25_000): Promise<number[] | null> {
  if (!apiKey) return null;
  try {
    const response = await fetchWithTimeout('https://api.openai.com/v1/embeddings', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: embeddingModel, input }),
    }, timeoutMs);
    if (!response.ok) return null;
    const payload = await response.json();
    return payload.data?.[0]?.embedding ?? null;
  } catch { return null; }
}

export const toVector = (vector: number[]) => `[${vector.join(',')}]`;
