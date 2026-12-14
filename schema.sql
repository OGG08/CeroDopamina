-- ============================================================================
-- DOPAMINA CERO · Reto en Pareja XO — Usuarios y Salas en tiempo real
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

create table if not exists public.xo_rooms (
  room_code text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.xo_users (
  username text primary key,
  display_name text not null,
  password_hash text not null,
  room_code text not null,
  player_slot smallint not null check (player_slot in (1, 2)),
  created_at timestamptz not null default now()
);

create index if not exists idx_xo_users_room
  on public.xo_users (room_code);

create or replace function public.set_xo_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_xo_rooms_updated on public.xo_rooms;
create trigger trg_xo_rooms_updated
  before update on public.xo_rooms
  for each row execute function public.set_xo_updated_at();

alter table public.xo_rooms enable row level security;
alter table public.xo_users enable row level security;

drop policy if exists "xo_rooms_all_access" on public.xo_rooms;
create policy "xo_rooms_all_access" on public.xo_rooms
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "xo_users_all_access" on public.xo_users;
create policy "xo_users_all_access" on public.xo_users
  for all to anon, authenticated using (true) with check (true);

-- Permisos explícitos para evitar error 42501 (permission denied for table)
grant usage on schema public to anon, authenticated;
grant all on public.xo_rooms to anon, authenticated;
grant all on public.xo_users to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'xo_rooms'
  ) then
    alter publication supabase_realtime add table public.xo_rooms;
  end if;
end $$;
