export type Channel = 'instagram' | 'tiktok' | 'whatsapp';
export type PieceStatus = 'borrador' | 'aprobado' | 'publicado';

export interface Project {
  id: string;
  user_id?: string;
  name: string;
  niche: string;
  description: string | null;
  current_step: 1 | 2 | 3;
  created_at: string;
  updated_at?: string;
}

export interface ResearchResult {
  summary: string;
  trends: { title: string; description: string }[];
  competitors: { name: string; strengths: string; opportunity: string }[];
  popular_searches: string[];
  insights: string[];
}

export interface StrategyResult {
  positioning: { statement: string; value_proposition: string; differentiators: string[] };
  tone_of_voice: { description: string; do: string[]; dont: string[]; example: string };
  channels: { name: string; priority: 'alta' | 'media' | 'baja'; reason: string; content_ideas: string[] }[];
  key_messages: string[];
}

export interface Research {
  id: string;
  project_id: string;
  query: string;
  result: ResearchResult;
  from_cache: boolean;
  is_mock: boolean;
  created_at: string;
  similarity?: number;
}

export interface Strategy {
  id: string;
  project_id: string;
  result: StrategyResult;
  is_mock: boolean;
  created_at: string;
}

export interface ContentPiece {
  id: string;
  project_id: string;
  strategy_id?: string | null;
  channel: Channel;
  format: string | null;
  title: string | null;
  copy: string;
  hashtags: string[];
  call_to_action: string | null;
  image_prompt?: string | null;
  image_path?: string | null;
  scheduled_date: string;
  status: PieceStatus;
  created_at: string;
  updated_at?: string;
}

export interface WorkspaceProject extends Project {
  research: Research | null;
  strategy: Strategy | null;
  pieces: ContentPiece[];
}
