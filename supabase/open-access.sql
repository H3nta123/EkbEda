-- TEMPORARY: no login. Anyone who has the site's address can read and write everything
-- (the publishable key is inside the site's JS). Run in SQL Editor after schema.sql.
-- The site must be built with VITE_OPEN_ACCESS=true. To go back to logins, run the block at the bottom.

alter table public.profiles alter column user_id drop not null;   -- profiles no longer belong to an account
alter table public.reviews  alter column user_id drop not null;

grant usage on schema public to anon;
grant select, insert, update         on public.profiles      to anon;
grant select, insert, update, delete on public.reviews       to anon;
grant select, insert, delete         on public.wish          to anon;
grant select, insert                 on public.custom_places to anon;

create policy "open access" on public.profiles      for all to anon using (true) with check (true);
create policy "open access" on public.reviews       for all to anon using (true) with check (slot in ('a', 'b'));
create policy "open access" on public.wish          for all to anon using (true) with check (slot in ('a', 'b'));
create policy "open access" on public.custom_places for all to anon using (true) with check (slot in ('a', 'b'));

/* ---- To close it again (logins back), run:
drop policy "open access" on public.profiles;
drop policy "open access" on public.reviews;
drop policy "open access" on public.wish;
drop policy "open access" on public.custom_places;
revoke all on public.profiles, public.reviews, public.wish, public.custom_places from anon;
delete from public.profiles where user_id is null;   -- names given without an account; their reviews go too
---- */
