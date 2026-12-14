-- ============================================================================
-- DOPAMINA CERO · Reto en Pareja XO — Tabla en tiempo real para Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

create table if not exists public.xo_rooms (
  room_code text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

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

drop policy if exists "xo_rooms_all_access" on public.xo_rooms;
create policy "xo_rooms_all_access" on public.xo_rooms
  for all using (true) with check (true);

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
