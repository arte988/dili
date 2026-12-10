-- =====================================================================
-- Marketing IA — esquema de base de datos (Supabase / Postgres + pgvector)
-- Pegar completo en: Supabase Dashboard > SQL Editor > Run
-- Es idempotente: se puede correr varias veces sin error.
-- =====================================================================

-- 1) Extensión pgvector (en Supabase vive en el esquema "extensions")
create extension if not exists vector with schema extensions;

-- 2) Utilidad: updated_at automático
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3) Tablas -----------------------------------------------------------

-- Proyectos: un negocio / nicho por proyecto
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null,
  niche        text not null,
  description  text,
  current_step smallint not null default 1 check (current_step between 1 and 3),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Paso 1: investigación de mercado (+ embedding para caché semántica)
create table if not exists public.research (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  query       text not null,                 -- nicho/producto tal como lo escribió el usuario
  result      jsonb not null,                -- { trends, competitors, popular_searches, insights }
  embedding   extensions.vector(1536),       -- text-embedding-3-small
  from_cache  boolean not null default false,
  is_mock     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Paso 2: estrategias
create table if not exists public.strategies (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects (id) on delete cascade,
  research_id  uuid references public.research (id) on delete set null,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  result       jsonb not null,               -- { positioning, tone_of_voice, channels, key_messages }
  is_mock      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Paso 3: piezas de contenido (calendario)
create table if not exists public.content_pieces (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects (id) on delete cascade,
  strategy_id     uuid references public.strategies (id) on delete set null,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  channel         text not null check (channel in ('instagram', 'tiktok', 'whatsapp')),
  format          text,                       -- post, reel, carrusel, historia, estado, mensaje
  title           text,
  copy            text not null,
  hashtags        text[] not null default '{}',
  call_to_action  text,
  image_prompt    text,                       -- idea visual sugerida por la IA
  image_path      text,                       -- ruta en Storage: <user_id>/<piece_id>.<ext>
  scheduled_date  date not null,
  status          text not null default 'borrador' check (status in ('borrador', 'aprobado', 'publicado')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 4) Índices ------------------------------------------------------------
create index if not exists projects_user_idx        on public.projects (user_id, created_at desc);
create index if not exists research_project_idx     on public.research (project_id, created_at desc);
create index if not exists research_user_idx        on public.research (user_id);
create index if not exists strategies_project_idx   on public.strategies (project_id, created_at desc);
create index if not exists content_project_date_idx on public.content_pieces (project_id, scheduled_date);

-- Índice vectorial (coseno). Con pocos datos no es obligatorio, pero luce bien en el pitch.
create index if not exists research_embedding_idx
  on public.research using hnsw (embedding extensions.vector_cosine_ops);

-- 5) Triggers updated_at ------------------------------------------------
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists content_pieces_set_updated_at on public.content_pieces;
create trigger content_pieces_set_updated_at
  before update on public.content_pieces
  for each row execute function public.set_updated_at();

-- 6) Row Level Security: cada usuario ve solo lo suyo -------------------
alter table public.projects       enable row level security;
alter table public.research       enable row level security;
alter table public.strategies     enable row level security;
alter table public.content_pieces enable row level security;

-- projects
drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own" on public.projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own" on public.projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_delete_own" on public.projects
  for delete to authenticated using ((select auth.uid()) = user_id);

-- research
drop policy if exists "research_select_own" on public.research;
create policy "research_select_own" on public.research
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "research_insert_own" on public.research;
create policy "research_insert_own" on public.research
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "research_update_own" on public.research;
create policy "research_update_own" on public.research
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "research_delete_own" on public.research;
create policy "research_delete_own" on public.research
  for delete to authenticated using ((select auth.uid()) = user_id);

-- strategies
drop policy if exists "strategies_select_own" on public.strategies;
create policy "strategies_select_own" on public.strategies
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "strategies_insert_own" on public.strategies;
create policy "strategies_insert_own" on public.strategies
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "strategies_update_own" on public.strategies;
create policy "strategies_update_own" on public.strategies
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "strategies_delete_own" on public.strategies;
create policy "strategies_delete_own" on public.strategies
  for delete to authenticated using ((select auth.uid()) = user_id);

-- content_pieces
drop policy if exists "content_select_own" on public.content_pieces;
create policy "content_select_own" on public.content_pieces
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "content_insert_own" on public.content_pieces;
create policy "content_insert_own" on public.content_pieces
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "content_update_own" on public.content_pieces;
create policy "content_update_own" on public.content_pieces
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
drop policy if exists "content_delete_own" on public.content_pieces;
create policy "content_delete_own" on public.content_pieces
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Permisos de tabla para usuarios con sesión (RLS sigue filtrando las filas)
grant select, insert, update, delete
  on public.projects, public.research, public.strategies, public.content_pieces
  to authenticated;

-- 7) Búsqueda semántica en caché: match_research ------------------------
-- SECURITY INVOKER: respeta RLS, así que solo compara contra investigaciones
-- del usuario autenticado. La Edge Function debe llamar con el JWT del usuario.
create or replace function public.match_research(
  query_embedding  extensions.vector(1536),
  match_threshold  float default 0.85,
  match_count      int   default 3
)
returns table (
  id          uuid,
  project_id  uuid,
  query       text,
  result      jsonb,
  similarity  float,
  created_at  timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    r.id,
    r.project_id,
    r.query,
    r.result,
    (1 - (r.embedding operator(extensions.<=>) query_embedding))::float as similarity,
    r.created_at
  from public.research r
  where r.embedding is not null
    and (1 - (r.embedding operator(extensions.<=>) query_embedding)) >= match_threshold
  order by r.embedding operator(extensions.<=>) query_embedding
  limit match_count;
$$;

revoke all on function public.match_research(extensions.vector, float, int) from public;
grant execute on function public.match_research(extensions.vector, float, int) to authenticated;

-- 8) Realtime para content_pieces --------------------------------------
alter table public.content_pieces replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'content_pieces'
  ) then
    alter publication supabase_realtime add table public.content_pieces;
  end if;
end
$$;

-- 9) Storage: bucket de imágenes de las piezas --------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-images', 'content-images', false, 5242880,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Ruta obligatoria: <user_id>/<archivo>. Solo el dueño puede subir/ver/borrar.
drop policy if exists "content_images_select_own" on storage.objects;
create policy "content_images_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'content-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "content_images_insert_own" on storage.objects;
create policy "content_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'content-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "content_images_update_own" on storage.objects;
create policy "content_images_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'content-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'content-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "content_images_delete_own" on storage.objects;
create policy "content_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'content-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- =====================================================================
-- Verificación rápida (opcional):
--   select extname from pg_extension where extname = 'vector';
--   select tablename from pg_tables where schemaname = 'public';
--   select * from pg_publication_tables where pubname = 'supabase_realtime';
--   select id, public from storage.buckets where id = 'content-images';
-- =====================================================================
