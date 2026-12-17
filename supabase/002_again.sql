-- Run once in SQL Editor if schema.sql was applied before the "Вернуться" list existed (17.12.2026).
create table public.again (            -- been there, want to go back
  place      text primary key,
  slot       text not null references public.profiles (slot) on delete cascade,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.again to authenticated;
alter table public.again enable row level security;
create policy "members read"   on public.again for select to authenticated using (public.my_slot() is not null);
create policy "members add"    on public.again for insert to authenticated with check (slot = public.my_slot());
create policy "members remove" on public.again for delete to authenticated using (public.my_slot() is not null);
alter publication supabase_realtime add table public.again;
