-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
-- Two profiles (slots a and b), each bound to one account. Only those two accounts can read anything;
-- each can change only their own review.

create table public.profiles (
  slot    text primary key check (slot in ('a', 'b')),          -- the primary key is what caps the site at two people
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  name    text not null check (char_length(name) between 1 and 20)
);

create table public.reviews (
  place      text not null,
  slot       text not null references public.profiles (slot) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  stars      int  not null check (stars between 1 and 5),
  body       text not null default '' check (char_length(body) <= 2000),
  visited    date not null default current_date,
  updated_at timestamptz not null default now(),
  primary key (place, slot)
);

create table public.wish (
  place      text primary key,
  slot       text not null references public.profiles (slot) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.again (            -- been there, want to go back
  place      text primary key,
  slot       text not null references public.profiles (slot) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.custom_places (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  kind       text not null check (kind in ('coffee', 'cafe', 'rest')),
  address    text not null default '' check (char_length(address) <= 120),
  lat        double precision not null check (lat between 56.5 and 57.1),
  lng        double precision not null check (lng between 60.2 and 61.0),
  slot       text not null references public.profiles (slot) on delete cascade,
  created_at timestamptz not null default now()
);

-- security definer: reads profiles without recursing through profiles' own policies
create function public.my_slot() returns text language sql stable security definer set search_path = public
as $$ select slot from public.profiles where user_id = auth.uid() $$;

-- Projects created with "Grant API access to new tables automatically" off expose nothing by default:
-- give signed-in users table access explicitly (the policies below still decide which rows). Anonymous visitors get none.
grant usage on schema public to authenticated;
grant select, insert, update          on public.profiles      to authenticated;
grant select, insert, update, delete  on public.reviews       to authenticated;
grant select, insert, delete          on public.wish          to authenticated;
grant select, insert, delete          on public.again         to authenticated;
grant select, insert                  on public.custom_places to authenticated;
revoke all on public.profiles, public.reviews, public.wish, public.again, public.custom_places from anon;
revoke execute on function public.my_slot() from public, anon;
grant  execute on function public.my_slot() to authenticated;

alter table public.profiles      enable row level security;
alter table public.reviews       enable row level security;
alter table public.wish          enable row level security;
alter table public.again         enable row level security;
alter table public.custom_places enable row level security;

-- profiles: any signed-in account may see who took which slot (the claim screen needs it) and take a free one for itself
create policy "see profiles"   on public.profiles for select to authenticated using (true);
create policy "claim a slot"   on public.profiles for insert to authenticated with check (user_id = auth.uid() and public.my_slot() is null);
create policy "rename myself"  on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reviews: both read, each writes only their own
create policy "members read"   on public.reviews for select to authenticated using (public.my_slot() is not null);
create policy "write own"      on public.reviews for insert to authenticated with check (user_id = auth.uid() and slot = public.my_slot());
create policy "update own"     on public.reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and slot = public.my_slot());
create policy "delete own"     on public.reviews for delete to authenticated using (user_id = auth.uid());

-- wishlist and added places are shared
create policy "members read"   on public.wish for select to authenticated using (public.my_slot() is not null);
create policy "members add"    on public.wish for insert to authenticated with check (slot = public.my_slot());
create policy "members remove" on public.wish for delete to authenticated using (public.my_slot() is not null);
create policy "members read"   on public.again for select to authenticated using (public.my_slot() is not null);
create policy "members add"    on public.again for insert to authenticated with check (slot = public.my_slot());
create policy "members remove" on public.again for delete to authenticated using (public.my_slot() is not null);
create policy "members read"   on public.custom_places for select to authenticated using (public.my_slot() is not null);
create policy "members add"    on public.custom_places for insert to authenticated with check (slot = public.my_slot());

-- live updates when the other person saves something
alter publication supabase_realtime add table public.profiles, public.reviews, public.wish, public.again, public.custom_places;
