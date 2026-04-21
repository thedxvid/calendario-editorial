-- =====================================================================
-- Editorial Calendar — Schema inicial
-- Multi-tenancy via workspaces + RLS por membership.
-- =====================================================================

create extension if not exists "pgcrypto";

-- =====================================================================
-- ENUMS
-- =====================================================================

create type public.workspace_role as enum ('owner', 'editor', 'viewer');

create type public.content_status as enum (
  'ideia',
  'roteirizado',
  'gravar',
  'editar',
  'agendado',
  'publicado'
);

create type public.ai_generation_kind as enum (
  'full_content',     -- ideia + roteiro + hooks de uma vez
  'idea_only',
  'script_only',
  'hooks_written',
  'hooks_visual',
  'stories'
);

-- =====================================================================
-- CORE: profiles + workspaces
-- =====================================================================

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'editor',
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index on public.workspace_members(user_id);

-- Helper function: retorna workspace_ids do usuário autenticado.
-- SECURITY DEFINER para evitar recursão em RLS policies.
create or replace function public.current_user_workspaces()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id from public.workspace_members where user_id = auth.uid();
$$;

-- =====================================================================
-- TAXONOMY (seeded) — compartilhado entre todos workspaces
-- =====================================================================

create table public.pillars (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  color text not null,
  target_percentage int not null check (target_percentage between 0 and 100),
  order_index int not null default 0
);

create table public.platforms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  icon text,
  order_index int not null default 0
);

create table public.formats (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  order_index int not null default 0
);

-- =====================================================================
-- PRODUCTS + CAMPAIGNS (layer de fundo do calendário)
-- =====================================================================

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  color text not null default '#E8734A',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.products(workspace_id);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  start_date date not null,
  end_date date not null,
  color text not null default '#E8734A',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index on public.campaigns(workspace_id, start_date, end_date);

-- =====================================================================
-- CONTENTS (o evento editorial)
-- =====================================================================

create table public.contents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  scheduled_date date not null,      -- data de publicação planejada
  record_date date,                  -- dia de gravação (pode diferir de scheduled_date)
  pillar_id uuid references public.pillars(id),
  format_id uuid references public.formats(id),
  platform_ids uuid[] not null default '{}',  -- multi-plataforma (cross-post)
  campaign_id uuid references public.campaigns(id) on delete set null,
  status public.content_status not null default 'ideia',
  idea_title text,
  idea_angle text,
  script text,
  caption text,
  cta text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.contents(workspace_id, scheduled_date);
create index on public.contents(workspace_id, record_date) where record_date is not null;
create index on public.contents(campaign_id) where campaign_id is not null;

-- =====================================================================
-- VARIAÇÕES (hooks + stories + assets)
-- =====================================================================

create table public.content_hooks_visual (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  order_index int not null default 0,
  image_url text,
  prompt text,
  is_selected boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.content_hooks_visual(content_id, order_index);

create table public.content_hooks_written (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  order_index int not null default 0,
  text text not null,
  is_selected boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.content_hooks_written(content_id, order_index);

create table public.content_stories (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  order_index int not null default 0,
  card_image_url text,
  card_text text,
  created_at timestamptz not null default now()
);

create index on public.content_stories(content_id, order_index);

create table public.content_assets (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  kind text not null,                  -- 'reference' | 'bcut' | 'final' | 'other'
  url text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index on public.content_assets(content_id);

-- =====================================================================
-- AI GENERATIONS LOG
-- =====================================================================

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  content_id uuid references public.contents(id) on delete set null,
  kind public.ai_generation_kind not null,
  model text not null,
  prompt_hash text,
  output_json jsonb,
  cost_usd numeric(10, 6),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index on public.ai_generations(workspace_id, created_at desc);
create index on public.ai_generations(content_id) where content_id is not null;

-- =====================================================================
-- UPDATED_AT TRIGGERS
-- =====================================================================

create or replace function public.tg_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger tg_products_updated_at before update on public.products
  for each row execute function public.tg_touch_updated_at();
create trigger tg_campaigns_updated_at before update on public.campaigns
  for each row execute function public.tg_touch_updated_at();
create trigger tg_contents_updated_at before update on public.contents
  for each row execute function public.tg_touch_updated_at();

-- =====================================================================
-- NEW USER → profile + workspace pessoal
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ws_id uuid;
  base_slug text;
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));

  base_slug := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9]+', '-', 'g'));

  insert into public.workspaces (name, slug, created_by)
  values ('Meu Calendário', base_slug || '-' || substr(new.id::text, 1, 6), new.id)
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_id, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.pillars enable row level security;
alter table public.platforms enable row level security;
alter table public.formats enable row level security;
alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.contents enable row level security;
alter table public.content_hooks_visual enable row level security;
alter table public.content_hooks_written enable row level security;
alter table public.content_stories enable row level security;
alter table public.content_assets enable row level security;
alter table public.ai_generations enable row level security;

-- Profiles: dono
create policy profiles_self on public.profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Taxonomy tables: leitura pública autenticada
create policy pillars_read on public.pillars for select using (auth.uid() is not null);
create policy platforms_read on public.platforms for select using (auth.uid() is not null);
create policy formats_read on public.formats for select using (auth.uid() is not null);

-- Workspaces: membros veem; owner atualiza
create policy workspaces_select on public.workspaces for select
  using (id in (select public.current_user_workspaces()));

create policy workspaces_insert on public.workspaces for insert
  with check (created_by = auth.uid());

create policy workspaces_update on public.workspaces for update
  using (
    exists (
      select 1 from public.workspace_members m
      where m.workspace_id = id and m.user_id = auth.uid() and m.role = 'owner'
    )
  );

-- workspace_members: vê quem está no mesmo workspace
create policy members_select on public.workspace_members for select
  using (workspace_id in (select public.current_user_workspaces()));

create policy members_insert on public.workspace_members for insert
  with check (
    exists (
      select 1 from public.workspace_members m
      where m.workspace_id = workspace_id and m.user_id = auth.uid() and m.role = 'owner'
    )
  );

create policy members_delete on public.workspace_members for delete
  using (
    exists (
      select 1 from public.workspace_members m
      where m.workspace_id = workspace_members.workspace_id
        and m.user_id = auth.uid() and m.role = 'owner'
    )
  );

-- Generic policy builder via loop: products / campaigns / contents / hooks / stories / assets / ai_generations
-- Pattern: workspace_id IN (current_user_workspaces)

-- products
create policy products_all on public.products for all
  using (workspace_id in (select public.current_user_workspaces()))
  with check (workspace_id in (select public.current_user_workspaces()));

-- campaigns
create policy campaigns_all on public.campaigns for all
  using (workspace_id in (select public.current_user_workspaces()))
  with check (workspace_id in (select public.current_user_workspaces()));

-- contents
create policy contents_all on public.contents for all
  using (workspace_id in (select public.current_user_workspaces()))
  with check (workspace_id in (select public.current_user_workspaces()));

-- Tables children-of-content: resolve via JOIN em contents
create policy hooks_visual_all on public.content_hooks_visual for all
  using (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  )
  with check (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  );

create policy hooks_written_all on public.content_hooks_written for all
  using (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  )
  with check (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  );

create policy stories_all on public.content_stories for all
  using (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  )
  with check (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  );

create policy assets_all on public.content_assets for all
  using (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  )
  with check (
    content_id in (
      select id from public.contents where workspace_id in (select public.current_user_workspaces())
    )
  );

create policy ai_generations_all on public.ai_generations for all
  using (workspace_id in (select public.current_user_workspaces()))
  with check (workspace_id in (select public.current_user_workspaces()));

-- =====================================================================
-- STORAGE: bucket privado para hook visuals + story cards
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-media', 'content-media', true, 10485760, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Upload: usuário autenticado pode uploadar no seu próprio path
create policy "content_media_upload" on storage.objects for insert
  with check (
    bucket_id = 'content-media' and auth.uid() is not null
  );

create policy "content_media_read" on storage.objects for select
  using (bucket_id = 'content-media');
