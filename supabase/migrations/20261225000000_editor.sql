-- The website editor: longer articles with a photo, repeating dates and changed page texts.
-- Run after 20261224000000_init.sql.

-- Dates that repeat -----------------------------------------------------------
alter table public.events
  add column time_of_day text not null default '' check (time_of_day = '' or time_of_day ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column repeat text not null default '' check (repeat in ('','weekly','biweekly','monthly')),
  add column repeat_until date,
  add column skip date[] not null default '{}' check (cardinality(skip) <= 200),
  add check (repeat_until is null or repeat_until >= starts_on);

-- Articles --------------------------------------------------------------------
alter table public.news drop constraint news_body_en_check, drop constraint news_body_sr_check;
alter table public.news
  add check (length(body_en) <= 20000),
  add check (length(body_sr) <= 20000),
  -- The editor makes photos smaller first (about 250 KB), so they can live next to the text.
  add column image text not null default '' check (length(image) <= 600000 and (image = '' or image ~ '^data:image/jpeg;base64,')),
  add column image_alt_en text not null default '' check (length(image_alt_en) <= 200),
  add column image_alt_sr text not null default '' check (length(image_alt_sr) <= 200),
  add check (image = '' or (image_alt_en <> '' and image_alt_sr <> ''));
-- An article with a later date stays hidden until that day in Belgrade.
drop policy public_read on public.news;
create policy public_read on public.news for select to anon, authenticated
  using (published and published_on <= (now() at time zone 'Europe/Belgrade')::date);

-- Page texts changed by hand --------------------------------------------------
create table public.page_texts (
  key text primary key check (key ~ '^[a-z]+:[a-z0-9]+$'),
  en text not null default '' check (length(en) <= 2000),
  sr text not null default '' check (length(sr) <= 2000),
  updated_at timestamptz not null default now()
);
alter table public.page_texts enable row level security;
create policy public_read on public.page_texts for select to anon, authenticated using (true);
create policy manage on public.page_texts for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
revoke all on public.page_texts from anon, authenticated;
grant select on public.page_texts to anon, authenticated;
grant insert, update, delete on public.page_texts to authenticated;

-- Sign-up: a repeating date stays open until its last time ----------------------
create or replace function public.sign_up(p_event uuid, p_name text, p_email text, p_under_15 boolean, p_guardian text, p_note text, p_consent boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.events; taken int; st text := 'new'; re text := '^[^@\s]+@[^@\s]+\.[^@\s]+$';
begin
  if p_consent is not true then raise exception 'Consent is needed'; end if;
  if length(trim(coalesce(p_name,''))) not between 2 and 120 then raise exception 'Enter a full name'; end if;
  if length(coalesce(p_email,'')) > 200 or coalesce(p_email,'') !~ re then raise exception 'Check the email address'; end if;
  if p_under_15 and (coalesce(p_guardian,'') !~ re or lower(p_guardian) = lower(p_email)) then raise exception 'Add a parent or guardian''s email'; end if;
  select * into v from public.events where id = p_event and published and signup_open
    and case when repeat = '' then coalesce(ends_on, starts_on) >= current_date else repeat_until is null or repeat_until >= current_date end for update;
  if v.id is null then raise exception 'Sign-up is closed'; end if;
  if (select count(*) from public.signups where event_id = p_event and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many sign-ups at once. Try again in a minute.'; end if;
  select count(*) into taken from public.signups where event_id = p_event and status in ('new','accepted');
  if v.capacity is not null and taken >= v.capacity then st := 'waitlist'; end if;
  insert into public.signups(event_id, full_name, email, under_15, guardian_email, note, status)
    values (p_event, trim(p_name), trim(p_email), coalesce(p_under_15,false), case when p_under_15 then trim(p_guardian) end, left(coalesce(p_note,''),500), st)
    on conflict do nothing;   -- same answer for a repeat, so nobody can test whose email is on the list
  return st;
end $$;
