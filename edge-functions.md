# edge-functions.md — Esqueleto de referencia de las Edge Functions

Código de referencia para adaptar, no definitivo. Deno + supabase-js + `fetch` a OpenAI.

## Comandos útiles
```bash
supabase login
supabase link --project-ref <PROJECT_REF>
supabase secrets set OPENAI_API_KEY=sk-... OPENAI_CHAT_MODEL=gpt-4o-mini
supabase functions deploy research
supabase functions deploy strategy
supabase functions deploy content
supabase functions logs research      # ver logs si algo falla
```
`SUPABASE_URL` y `SUPABASE_ANON_KEY` ya vienen inyectadas en las Edge Functions; no hace falta configurarlas.
Para probar local: `supabase functions serve research --env-file supabase/.env.local`.

## `supabase/functions/_shared/cors.ts`
```ts
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
```

## `supabase/functions/_shared/openai.ts`
```ts
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
const CHAT_MODEL = Deno.env.get('OPENAI_CHAT_MODEL') ?? 'gpt-4o-mini';
const EMBEDDING_MODEL = 'text-embedding-3-small'; // 1536 dimensiones

async function fetchWithTimeout(url: string, init: RequestInit, ms = 25000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Devuelve el JSON parseado del modelo, o null si falla (para usar mock). */
export async function chatJSON(system: string, user: string): Promise<any | null> {
  if (!OPENAI_API_KEY) return null;
  try {
    const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: CHAT_MODEL,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) {
      console.error('OpenAI chat error', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content ?? '';
    return JSON.parse(text);
  } catch (e) {
    console.error('OpenAI chat exception', e);
    return null;
  }
}

/** Embedding de 1536 dimensiones, o null si falla. */
export async function embed(input: string): Promise<number[] | null> {
  if (!OPENAI_API_KEY) return null;
  try {
    const res = await fetchWithTimeout('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: EMBEDDING_MODEL, input }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data?.[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

/** pgvector acepta el formato texto '[0.1,0.2,...]' */
export const toVector = (v: number[]) => `[${v.join(',')}]`;
```

## `supabase/functions/_shared/supabase.ts` — cliente con el JWT del usuario
```ts
import { createClient } from 'npm:@supabase/supabase-js@2';

export function userClient(req: Request) {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
  );
}
```
Así RLS se aplica y `auth.uid()` funciona dentro de `match_research`.

---

## `supabase/functions/research/index.ts`
```ts
import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON, embed, toVector } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts'; // creá este archivo con el bloque "Cliente Supabase" de arriba
import { RESEARCH_SYSTEM, researchUser, MOCK_RESEARCH } from '../_shared/prompts.ts'; // creá este archivo con los prompts y mocks de PROMPTS.md

const MATCH_THRESHOLD = 0.85;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);

    const { project_id, niche } = await req.json();
    if (!project_id || !niche?.trim()) return json({ error: 'Faltan project_id o niche' }, 400);

    const { data: project } = await supabase.from('projects').select('*').eq('id', project_id).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);

    // 1) Embedding del nicho
    const vector = await embed(niche.trim());

    // 2) ¿Hay una investigación parecida en caché? (solo del mismo usuario, por RLS)
    if (vector) {
      const { data: matches } = await supabase.rpc('match_research', {
        query_embedding: toVector(vector),
        match_threshold: MATCH_THRESHOLD,
        match_count: 1,
      });
      if (matches && matches.length > 0) {
        const { data: row } = await supabase.from('research').insert({
          project_id, query: niche.trim(), result: matches[0].result,
          embedding: toVector(vector), from_cache: true,
        }).select().single();
        return json({ research: row, from_cache: true, similarity: matches[0].similarity, is_mock: false });
      }
    }

    // 3) Llamar a la IA
    let result = await chatJSON(
      RESEARCH_SYSTEM,
      researchUser({ niche, project_name: project.name, project_description: project.description ?? '' }),
    );
    let isMock = false;
    if (!result || !Array.isArray(result.trends)) {
      result = MOCK_RESEARCH;
      isMock = true;
    }

    // 4) Guardar
    const { data: row, error } = await supabase.from('research').insert({
      project_id, query: niche.trim(), result,
      embedding: vector ? toVector(vector) : null, is_mock: isMock,
    }).select().single();
    if (error) return json({ error: error.message }, 500);

    return json({ research: row, from_cache: false, is_mock: isMock });
  } catch (e) {
    console.error(e);
    return json({ error: 'Error inesperado en research' }, 500);
  }
});
```

---

## `supabase/functions/strategy/index.ts`
```ts
import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts';
import { STRATEGY_SYSTEM, strategyUser, MOCK_STRATEGY } from '../_shared/prompts.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);

    const { project_id } = await req.json();
    const { data: project } = await supabase.from('projects').select('*').eq('id', project_id).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);

    const { data: research } = await supabase.from('research')
      .select('*').eq('project_id', project_id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!research) return json({ error: 'Primero generá la investigación' }, 400);

    let result = await chatJSON(
      STRATEGY_SYSTEM,
      strategyUser({
        project_name: project.name,
        niche: project.niche,
        research_result_json: JSON.stringify(research.result),
      }),
    );
    let isMock = false;
    if (!result || !result.positioning) {
      result = MOCK_STRATEGY;
      isMock = true;
    }

    const { data: row, error } = await supabase.from('strategies').insert({
      project_id, research_id: research.id, result, is_mock: isMock,
    }).select().single();
    if (error) return json({ error: error.message }, 500);

    await supabase.from('projects').update({ current_step: 2 }).eq('id', project_id);
    return json({ strategy: row, is_mock: isMock });
  } catch (e) {
    console.error(e);
    return json({ error: 'Error inesperado en strategy' }, 500);
  }
});
```

---

## `supabase/functions/content/index.ts`
```ts
import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts';
import { CONTENT_SYSTEM, contentUser, MOCK_CONTENT } from '../_shared/prompts.ts';

const CHANNELS = ['instagram', 'tiktok', 'whatsapp'];
const addDays = (iso: string, d: number) => {
  const dt = new Date(iso + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + d);
  return dt.toISOString().slice(0, 10);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);

    const body = await req.json();
    const project_id: string = body.project_id;
    const weeks: number = body.weeks === 4 ? 4 : 2;
    const start_date: string = body.start_date ?? new Date().toISOString().slice(0, 10);
    const end_date = addDays(start_date, weeks * 7 - 1);

    const { data: project } = await supabase.from('projects').select('*').eq('id', project_id).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);

    const { data: strategy } = await supabase.from('strategies')
      .select('*').eq('project_id', project_id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!strategy) return json({ error: 'Primero generá la estrategia' }, 400);

    const { data: research } = await supabase.from('research')
      .select('result').eq('project_id', project_id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();

    let out = await chatJSON(
      CONTENT_SYSTEM,
      contentUser({
        project_name: project.name, niche: project.niche,
        start_date, end_date, weeks, piece_count: weeks * 4,
        strategy_result_json: JSON.stringify(strategy.result),
        research_result_json: JSON.stringify(research?.result ?? {}),
      }),
    );
    let isMock = false;
    if (!out || !Array.isArray(out.pieces) || out.pieces.length === 0) {
      out = MOCK_CONTENT; // reubicar fechas del mock dentro del rango
      isMock = true;
    }

    // Normalizar y validar piezas
    const rows = out.pieces
      .filter((p: any) => p && typeof p.copy === 'string')
      .map((p: any, i: number) => {
        let date = /^\d{4}-\d{2}-\d{2}$/.test(p.scheduled_date ?? '') ? p.scheduled_date : null;
        if (isMock || !date || date < start_date || date > end_date) {
          date = addDays(start_date, Math.min(i * 2, weeks * 7 - 1));
        }
        return {
          project_id,
          strategy_id: strategy.id,
          channel: CHANNELS.includes(p.channel) ? p.channel : CHANNELS[i % 3],
          format: p.format ?? null,
          title: p.title ?? null,
          copy: p.copy,
          hashtags: Array.isArray(p.hashtags) ? p.hashtags : [],
          call_to_action: p.call_to_action ?? null,
          image_prompt: p.image_prompt ?? null,
          scheduled_date: date,
          status: 'borrador',
        };
      });

    const { data: pieces, error } = await supabase.from('content_pieces').insert(rows).select();
    if (error) return json({ error: error.message }, 500);

    await supabase.from('projects').update({ current_step: 3 }).eq('id', project_id);
    return json({ pieces, is_mock: isMock });
  } catch (e) {
    console.error(e);
    return json({ error: 'Error inesperado en content' }, 500);
  }
});
```

---

## Llamada desde el frontend
```ts
// src/lib/api.ts
import { supabase } from './supabase';

export async function runResearch(project_id: string, niche: string) {
  const { data, error } = await supabase.functions.invoke('research', { body: { project_id, niche } });
  if (error) throw error;
  return data as { research: Research; from_cache: boolean; similarity?: number; is_mock: boolean };
}
// Igual para 'strategy' ({ project_id }) y 'content' ({ project_id, weeks, start_date }).
```
`supabase.functions.invoke` envía automáticamente el JWT de la sesión.

## Realtime en el frontend (paso 3)
```ts
const channel = supabase
  .channel(`content-${projectId}`)
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'content_pieces', filter: `project_id=eq.${projectId}` },
    () => refetchPieces())
  .subscribe();
// limpiar: supabase.removeChannel(channel)
```

## Storage: subir imagen de una pieza
```ts
const path = `${user.id}/${piece.id}.${ext}`;
await supabase.storage.from('content-images').upload(path, file, { upsert: true });
await supabase.from('content_pieces').update({ image_path: path }).eq('id', piece.id);
const { data } = await supabase.storage.from('content-images').createSignedUrl(path, 3600);
```
