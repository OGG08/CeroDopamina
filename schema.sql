-- ============================================================================
-- DOPAMINA CERO: Reto en pareja — Esquema completo para Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

-- 1. Extensión para UUIDs
create extension if not exists "pgcrypto";

-- 2. Salas compartidas por código de pareja
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  player1_name text not null default 'Jugador 1',
  player2_name text not null default 'Jugador 2',
  created_at timestamptz not null default now()
);

-- 3. Pruebas de misiones diarias (Matriz semanal + Muro de pruebas)
create table if not exists public.mission_proofs (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(room_code) on delete cascade,
  week_number integer not null check (week_number >= 1),
  day_index integer not null check (day_index >= 0 and day_index <= 6), -- 0 = Lun .. 6 = Dom
  mission_id text not null, -- 'digital' | 'food' | 'movement' | 'growth' | 'couple' | 'reflection'
  player_id smallint not null check (player_id in (1, 2)),
  xp_value integer not null check (xp_value in (1, 2)),
  image_url text not null,
  comment text not null default '',
  status text not null default 'pending' check (status in ('pending', 'validated', 'reported')),
  validated_by smallint check (validated_by in (1, 2)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (room_code, week_number, day_index, mission_id, player_id)
);

-- 4. Reflexión semanal compartida (5 preguntas)
create table if not exists public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(room_code) on delete cascade,
  week_number integer not null check (week_number >= 1),
  went_well text not null default '',
  improved text not null default '',
  hardest text not null default '',
  mood_score smallint not null default 7 check (mood_score >= 1 and mood_score <= 10),
  next_goal text not null default '',
  updated_by smallint check (updated_by in (1, 2)),
  updated_at timestamptz not null default now(),
  unique (room_code, week_number)
);

-- 5. Recompensas (predeterminadas + personalizadas por sala)
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(room_code) on delete cascade,
  title text not null,
  description text not null default '',
  is_custom boolean not null default false,
  claimed_week integer,
  created_at timestamptz not null default now()
);

-- 6. Índices para rendimiento
create index if not exists idx_mission_proofs_room_week
  on public.mission_proofs (room_code, week_number);

create index if not exists idx_rewards_room
  on public.rewards (room_code);

-- 7. Trigger para updated_at automático
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_mission_proofs_updated on public.mission_proofs;
create trigger trg_mission_proofs_updated
  before update on public.mission_proofs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_weekly_reflections_updated on public.weekly_reflections;
create trigger trg_weekly_reflections_updated
  before update on public.weekly_reflections
  for each row execute function public.set_updated_at();

-- 8. Row Level Security (RLS)
-- Acceso rápido por código de sala compartido sin fricción de login clásico.
alter table public.rooms enable row level security;
alter table public.mission_proofs enable row level security;
alter table public.weekly_reflections enable row level security;
alter table public.rewards enable row level security;

drop policy if exists "rooms_all_access" on public.rooms;
create policy "rooms_all_access" on public.rooms
  for all using (true) with check (true);

drop policy if exists "mission_proofs_all_access" on public.mission_proofs;
create policy "mission_proofs_all_access" on public.mission_proofs
  for all using (true) with check (true);

drop policy if exists "weekly_reflections_all_access" on public.weekly_reflections;
create policy "weekly_reflections_all_access" on public.weekly_reflections
  for all using (true) with check (true);

drop policy if exists "rewards_all_access" on public.rewards;
create policy "rewards_all_access" on public.rewards
  for all using (true) with check (true);

-- 9. Realtime para sincronización en tiempo real entre Jugador 1 y Jugador 2
alter publication supabase_realtime add table public.mission_proofs;
alter publication supabase_realtime add table public.weekly_reflections;
alter publication supabase_realtime add table public.rewards;

-- 10. Storage Bucket "proofs" para capturas y fotos
insert into storage.buckets (id, name, public)
values ('proofs', 'proofs', true)
on conflict (id) do update set public = true;

drop policy if exists "proofs_public_read" on storage.objects;
create policy "proofs_public_read" on storage.objects
  for select using (bucket_id = 'proofs');

drop policy if exists "proofs_public_insert" on storage.objects;
create policy "proofs_public_insert" on storage.objects
  for insert with check (bucket_id = 'proofs');

drop policy if exists "proofs_public_update" on storage.objects;
create policy "proofs_public_update" on storage.objects
  for update using (bucket_id = 'proofs');

drop policy if exists "proofs_public_delete" on storage.objects;
create policy "proofs_public_delete" on storage.objects
  for delete using (bucket_id = 'proofs');
