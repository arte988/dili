import type { ContentPiece, Research, Strategy } from '../types/db';
import { supabase } from './supabase';
import { localDateISO } from './dates';

export async function runResearch(projectId: string, niche: string) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('research', { body: { project_id: projectId, niche } });
  if (error) throw error;
  return data as { research: Research; from_cache: boolean; similarity?: number; is_mock: boolean };
}
export async function runStrategy(projectId: string) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('strategy', { body: { project_id: projectId } });
  if (error) throw error;
  return data as { strategy: Strategy; is_mock: boolean };
}
export async function runContent(projectId: string, weeks: number) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('content', { body: { project_id: projectId, weeks, start_date: localDateISO() } });
  if (error) throw error;
  return data as { pieces: ContentPiece[]; is_mock: boolean };
}
