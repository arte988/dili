import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts';
import { MOCK_STRATEGY, STRATEGY_SYSTEM, strategyUser } from '../_shared/prompts.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);
    const body = await req.json();
    const projectId = typeof body.project_id === 'string' ? body.project_id : '';
    if (!projectId) return json({ error: 'Falta project_id' }, 400);

    const { data: project } = await supabase.from('projects').select('id,name,niche').eq('id', projectId).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);
    const { data: research } = await supabase.from('research').select('*').eq('project_id', projectId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!research) return json({ error: 'Primero generá la investigación' }, 400);

    const generated = await chatJSON(STRATEGY_SYSTEM, strategyUser({ project_name: project.name, niche: project.niche, research_result_json: JSON.stringify(research.result) }));
    const isMock = !generated || typeof generated.positioning !== 'object' || !generated.tone_of_voice || !Array.isArray(generated.channels);
    const result = isMock ? MOCK_STRATEGY : generated;
    const { data: row, error } = await supabase.from('strategies').insert({ project_id: projectId, research_id: research.id, result, is_mock: isMock }).select().single();
    if (error) return json({ error: error.message }, 500);
    await supabase.from('projects').update({ current_step: 2 }).eq('id', projectId);
    return json({ strategy: row, is_mock: isMock });
  } catch (error) {
    console.error('strategy function failed', error);
    return json({ error: 'Error inesperado en strategy' }, 500);
  }
});
