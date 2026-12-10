import { corsHeaders, json } from '../_shared/cors.ts';
import { chatJSON } from '../_shared/openai.ts';
import { userClient } from '../_shared/supabase.ts';
import { CONTENT_SYSTEM, contentUser, MOCK_CONTENT } from '../_shared/prompts.ts';

const CHANNELS = ['instagram', 'tiktok', 'whatsapp'];
const addDays = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const supabase = userClient(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'No autorizado' }, 401);
    const body = await req.json();
    const projectId = typeof body.project_id === 'string' ? body.project_id : '';
    if (!projectId) return json({ error: 'Falta project_id' }, 400);
    const weeks = body.weeks === 4 ? 4 : 2;
    const today = new Date().toISOString().slice(0, 10);
    const startDate = typeof body.start_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.start_date) ? body.start_date : today;
    const endDate = addDays(startDate, weeks * 7 - 1);

    const { data: project } = await supabase.from('projects').select('id,name,niche').eq('id', projectId).maybeSingle();
    if (!project) return json({ error: 'Proyecto no encontrado' }, 404);
    const { data: strategy } = await supabase.from('strategies').select('*').eq('project_id', projectId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!strategy) return json({ error: 'Primero generá la estrategia' }, 400);
    const { data: research } = await supabase.from('research').select('result').eq('project_id', projectId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    const requestedPieces = Math.min(12, weeks * 4);
    let generated = await chatJSON(CONTENT_SYSTEM, contentUser({
      project_name: project.name, niche: project.niche, start_date: startDate, end_date: endDate, weeks,
      piece_count: requestedPieces, strategy_result_json: JSON.stringify(strategy.result), research_result_json: JSON.stringify(research?.result ?? {}),
    }));
    let isMock = !generated || !Array.isArray(generated.pieces) || !generated.pieces.length;
    if (isMock) {
      const mock = MOCK_CONTENT.pieces;
      generated = { pieces: Array.from({ length: requestedPieces }, (_, index) => ({ ...mock[index % mock.length], title: index < mock.length ? mock[index].title : `${mock[index % mock.length].title} · idea ${Math.floor(index / mock.length) + 1}` })) };
    }
    const inputPieces = Array.isArray(generated.pieces) ? generated.pieces : [];
    const rows = inputPieces.slice(0, 12).filter((piece: any) => piece && typeof piece.copy === 'string').map((piece: any, index: number) => {
      const validDate = typeof piece.scheduled_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(piece.scheduled_date) && piece.scheduled_date >= startDate && piece.scheduled_date <= endDate;
      return {
        project_id: projectId, strategy_id: strategy.id,
        channel: CHANNELS.includes(piece.channel) ? piece.channel : CHANNELS[index % CHANNELS.length],
        format: typeof piece.format === 'string' ? piece.format : 'publicación',
        title: typeof piece.title === 'string' ? piece.title : `Idea ${index + 1}`,
        copy: piece.copy, hashtags: Array.isArray(piece.hashtags) ? piece.hashtags.filter((tag: unknown) => typeof tag === 'string') : [],
        call_to_action: typeof piece.call_to_action === 'string' ? piece.call_to_action : '',
        image_prompt: typeof piece.image_prompt === 'string' ? piece.image_prompt : null,
        scheduled_date: isMock || !validDate ? addDays(startDate, Math.min(index * 2, weeks * 7 - 1)) : piece.scheduled_date,
        status: 'borrador',
      };
    });
    if (!rows.length) return json({ error: 'La IA no devolvió piezas válidas' }, 502);
    const { data: pieces, error } = await supabase.from('content_pieces').insert(rows).select();
    if (error) return json({ error: error.message }, 500);
    await supabase.from('projects').update({ current_step: 3 }).eq('id', projectId);
    return json({ pieces, is_mock: isMock });
  } catch (error) {
    console.error('content function failed', error);
    return json({ error: 'Error inesperado en content' }, 500);
  }
});
