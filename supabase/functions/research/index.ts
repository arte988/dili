import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON, embed, toVector } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts';
import { MOCK_RESEARCH, RESEARCH_SYSTEM, researchUser } from '../_shared/prompts.ts';

const MATCH_THRESHOLD = 0.85;
const validResearch = (value: Record<string, unknown> | null) => Boolean(value && Array.isArray(value.trends) && Array.isArray(value.competitors) && Array.isArray(value.popular_searches) && Array.isArray(value.insights) && typeof value.summary === 'string');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);

    const body = await req.json();
    const projectId = typeof body.project_id === 'string' ? body.project_id : '';
    const niche = typeof body.niche === 'string' ? body.niche.trim().slice(0, 500) : '';
    if (!projectId || !niche) return json({ error: 'Faltan project_id o niche' }, 400);

    const { data: project } = await supabase.from('projects').select('id,name,niche,description').eq('id', projectId).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);
    const deadline = Date.now() + 25_000;
    const vector = await embed(niche, 12_000);

    if (vector) {
      const { data: matches, error: matchError } = await supabase.rpc('match_research', {
        query_embedding: toVector(vector), match_threshold: MATCH_THRESHOLD, match_count: 1,
      });
      if (matchError) console.error('Research cache lookup failed', matchError.message);
      const match = matches?.[0];
      if (match) {
        const { data: row, error } = await supabase.from('research').insert({
          project_id: projectId, query: niche, result: match.result, embedding: toVector(vector), from_cache: true,
        }).select().single();
        if (error) return json({ error: error.message }, 500);
        return json({ research: row, from_cache: true, similarity: match.similarity, is_mock: false });
      }
    }

    const remaining = deadline - Date.now();
    const generated = remaining > 250
      ? await chatJSON(RESEARCH_SYSTEM, researchUser({ niche, project_name: project.name, project_description: project.description ?? '' }), remaining)
      : null;
    const isMock = !validResearch(generated);
    const result = isMock ? MOCK_RESEARCH : generated;
    const { data: row, error } = await supabase.from('research').insert({
      project_id: projectId, query: niche, result, embedding: vector ? toVector(vector) : null, is_mock: isMock,
    }).select().single();
    if (error) return json({ error: error.message }, 500);
    return json({ research: row, from_cache: false, is_mock: isMock });
  } catch (error) {
    console.error('research function failed', error);
    return json({ error: 'Error inesperado en research' }, 500);
  }
});
