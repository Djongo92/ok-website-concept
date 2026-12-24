-- Otvorena komunikacija: members area. Every table has row-level access on;
-- a table without a matching policy returns nothing.

create type public.app_role as enum ('member','debater','alum','trainer','tab','core');
create type public.request_status as enum ('waiting','approved','declined');

-- People and accounts -------------------------------------------------------
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (length(full_name) <= 120),
  created_at timestamptz not null default now()
);
-- A person can exist without an account (a speaker on an old tab).
create table public.persons (
  id uuid primary key default gen_random_uuid(),
  display_name text not null unique check (length(display_name) between 1 and 120),
  user_id uuid unique references auth.users(id) on delete set null,
  removed_at timestamptz
);
create table public.person_aliases (
  norm text primary key,
  person_id uuid not null references public.persons(id) on delete cascade
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  status public.request_status not null default 'waiting',
  requested_name text not null default '' check (length(requested_name) <= 120),
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  unique (user_id, role)
);

-- Tournaments ---------------------------------------------------------------
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 160),
  imported_by uuid references auth.users(id) on delete set null,
  imported_at timestamptz not null default now()
);
create table public.debates (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round int not null check (round between 1 and 50),
  room text not null,
  motion text not null,
  unique (tournament_id, round, room)
);
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  debate_id uuid not null references public.debates(id) on delete cascade,
  position text not null check (position in ('OG','OO','CG','CO')),
  team text not null,
  club text not null default '',
  points int not null check (points between 0 and 3),
  unique (debate_id, position),
  unique (debate_id, points)
);
create table public.speeches (
  entry_id uuid not null references public.entries(id) on delete cascade,
  turn int not null check (turn in (1,2)),
  person_id uuid not null references public.persons(id),
  score numeric(4,1) not null check (score between 50 and 100),
  primary key (entry_id, turn)
);
create index on public.speeches(person_id);
create table public.debate_judges (
  debate_id uuid primary key references public.debates(id) on delete cascade,
  judge text not null
);

-- Courses -------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table public.course_trainers (
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (course_id, user_id)
);
create table public.enrolments (
  course_id uuid not null references public.courses(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  stage int not null default 0 check (stage between 0 and 4),
  primary key (course_id, person_id)
);
create table public.attendance (
  course_id uuid not null,
  person_id uuid not null,
  week int not null check (week between 1 and 10),
  primary key (course_id, person_id, week),
  foreign key (course_id, person_id) references public.enrolments(course_id, person_id) on delete cascade
);

-- Public content and sign-up ------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'event' check (kind in ('course','tournament','event')),
  title_en text not null check (length(title_en) between 1 and 160),
  title_sr text not null check (length(title_sr) between 1 and 160),
  info_en text not null default '' check (length(info_en) <= 2000),
  info_sr text not null default '' check (length(info_sr) <= 2000),
  place text not null default '' check (length(place) <= 160),
  link text not null default '' check (link = '' or link ~ '^https://'),
  starts_on date not null,
  ends_on date,
  capacity int check (capacity > 0),
  signup_open boolean not null default false,
  published boolean not null default false,
  check (ends_on is null or ends_on >= starts_on)
);
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title_en text not null check (length(title_en) between 1 and 160),
  title_sr text not null check (length(title_sr) between 1 and 160),
  body_en text not null default '' check (length(body_en) <= 5000),
  body_sr text not null default '' check (length(body_sr) <= 5000),
  published_on date not null default current_date,
  published boolean not null default false
);
create table public.signups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null,
  email text not null,
  under_15 boolean not null default false,
  guardian_email text,
  guardian_confirmed_at timestamptz,
  note text not null default '',
  status text not null default 'new' check (status in ('new','waitlist','accepted','declined')),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (not under_15 or guardian_email is not null)
);
create unique index signups_once on public.signups(event_id, lower(email));

-- Consent, removal, log -----------------------------------------------------
create table public.consents (   -- append only: the latest row per kind counts
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('records','photos','newsletter')),
  given boolean not null,
  at timestamptz not null default now()
);
create table public.removal_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting','done')),
  requested_at timestamptz not null default now(),
  done_at timestamptz
);
create unique index one_open_removal on public.removal_requests(user_id) where status = 'waiting';
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  detail text not null default ''
);

-- Work boards ---------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  area text not null default '' check (length(area) <= 80),
  col int not null default 0 check (col between 0 and 3),
  owner text not null default '' check (length(owner) <= 80),
  due date,
  created_at timestamptz not null default now()
);
create table public.budget_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 80),
  planned numeric(12,2) not null default 0 check (planned >= 0)
);
create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  area_id uuid not null references public.budget_areas(id) on delete cascade,
  label text not null check (length(label) between 1 and 160),
  amount numeric(12,2) not null check (amount > 0),
  spent_on date not null default current_date
);

-- Alumni --------------------------------------------------------------------
create table public.alumni_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  visible boolean not null default false,
  debated_from int check (debated_from between 1997 and 2100),
  field text not null default '' check (length(field) <= 80),
  city text not null default '' check (length(city) <= 80),
  show_field boolean not null default false,
  show_city boolean not null default false,
  show_email boolean not null default false,
  offers text[] not null default '{}' check (offers <@ array['Judging','Mentoring','Career talks'])
);
create table public.alumni_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  message text not null default '' check (length(message) <= 500),
  status public.request_status not null default 'waiting',
  created_at timestamptz not null default now()
);
create unique index one_open_request on public.alumni_requests(from_user, to_user) where status = 'waiting';

-- Helpers. "security definer" functions check the caller themselves. ---------
create function public.has_role(variadic r public.app_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles u
    where u.user_id = (select auth.uid()) and u.status = 'approved' and u.role = any(r)) $$;
create function public.my_person() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.persons where user_id = (select auth.uid()) $$;
create function public.trains(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('trainer') and exists (select 1 from public.course_trainers t
    where t.course_id = c and t.user_id = (select auth.uid())) $$;
create function public.trains_person(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrolments e where e.person_id = p and public.trains(e.course_id)) $$;
-- Results: everyone active sees them, alumni only the debates they spoke in.
create function public.sees_debate(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('member','debater','trainer','tab','core')
    or (public.has_role('alum') and exists (select 1 from public.entries e
      join public.speeches s on s.entry_id = e.id
      where e.debate_id = d and s.person_id = public.my_person())) $$;
create function public.sees_entry(x uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.sees_debate(debate_id) from public.entries where id = x $$;
create function public.sees_speaker(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.speeches s where s.person_id = p and public.sees_entry(s.entry_id)) $$;
create function public.log(a text, d text default '') returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log(user_id, action, detail) values ((select auth.uid()), a, d) $$;

-- Row-level access ----------------------------------------------------------
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;

create policy own on public.profiles for select to authenticated using (user_id = (select auth.uid()) or public.has_role('core'));
create policy own_edit on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy see on public.persons for select to authenticated using (
  user_id = (select auth.uid()) or public.has_role('core') or public.trains_person(id) or public.sees_speaker(id));
create policy see on public.person_aliases for select to authenticated using (public.has_role('tab','core'));
create policy see on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or public.has_role('core'));

create policy see on public.tournaments for select to authenticated using (
  public.has_role('member','debater','trainer','tab','core')
  or exists (select 1 from public.debates d where d.tournament_id = tournaments.id));
create policy see on public.debates for select to authenticated using (public.sees_debate(id));
create policy see on public.entries for select to authenticated using (public.sees_debate(debate_id));
create policy see on public.speeches for select to authenticated using (public.sees_entry(entry_id));
create policy see on public.debate_judges for select to authenticated using (public.has_role('tab'));

create policy see on public.courses for select to authenticated using (public.has_role('core') or public.trains(id)
  or exists (select 1 from public.enrolments e where e.course_id = courses.id and e.person_id = public.my_person()));
create policy manage on public.courses for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
create policy manage on public.course_trainers for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
create policy see on public.enrolments for select to authenticated using (
  person_id = public.my_person() or public.has_role('core') or public.trains(course_id));
create policy see on public.attendance for select to authenticated using (
  person_id = public.my_person() or public.has_role('core') or public.trains(course_id));
create policy mark on public.attendance for insert to authenticated with check (public.trains(course_id));
create policy unmark on public.attendance for delete to authenticated using (public.trains(course_id));

create policy public_read on public.events for select to anon, authenticated using (published);
create policy manage on public.events for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
create policy public_read on public.news for select to anon, authenticated using (published);
create policy manage on public.news for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
create policy see on public.signups for select to authenticated using (public.has_role('core'));

create policy own on public.consents for select to authenticated using (user_id = (select auth.uid()) or public.has_role('core'));
create policy own_add on public.consents for insert to authenticated with check (user_id = (select auth.uid()));
create policy own on public.removal_requests for select to authenticated using (user_id = (select auth.uid()) or public.has_role('core'));
create policy own_add on public.removal_requests for insert to authenticated with check (user_id = (select auth.uid()) and status = 'waiting');
create policy see on public.audit_log for select to authenticated using (public.has_role('core'));

create policy team on public.tasks for all to authenticated using (public.has_role('trainer','tab','core')) with check (public.has_role('trainer','tab','core'));
create policy core on public.budget_areas for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));
create policy core on public.budget_items for all to authenticated using (public.has_role('core')) with check (public.has_role('core'));

create policy own on public.alumni_profiles for all to authenticated
  using (user_id = (select auth.uid()) and public.has_role('alum')) with check (user_id = (select auth.uid()) and public.has_role('alum'));
create policy own on public.alumni_requests for select to authenticated using ((select auth.uid()) in (from_user, to_user));

-- Views the portal reads. security_invoker keeps the rules above in force. ---
create view public.tab_rows with (security_invoker = true) as
  select e.id, t.name as event, d.round, d.motion, d.room, e.position, e.team, e.club, e.points,
    p1.display_name as speaker1, s1.score as score1, p2.display_name as speaker2, s2.score as score2, j.judge
  from public.entries e join public.debates d on d.id = e.debate_id join public.tournaments t on t.id = d.tournament_id
  join public.speeches s1 on s1.entry_id = e.id and s1.turn = 1 join public.persons p1 on p1.id = s1.person_id
  join public.speeches s2 on s2.entry_id = e.id and s2.turn = 2 join public.persons p2 on p2.id = s2.person_id
  left join public.debate_judges j on j.debate_id = d.id;
create view public.course_people with (security_invoker = true) as
  select p.id, p.display_name as name, c.id as course_id, c.name as "group", e.stage,
    coalesce((select array_agg(a.week order by a.week) from public.attendance a
      where a.course_id = e.course_id and a.person_id = e.person_id), '{}') as weeks
  from public.enrolments e join public.persons p on p.id = e.person_id join public.courses c on c.id = e.course_id;

-- Accounts ------------------------------------------------------------------
create function public.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles(user_id) values (new.id); return new; end $$;
create trigger ok_new_user after insert on auth.users for each row execute function public.on_new_user();

create function public.request_role(p_role public.app_role, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Log in first'; end if;
  if length(trim(coalesce(p_name,''))) not between 2 and 120 then raise exception 'Enter your full name'; end if;
  update public.profiles set full_name = trim(p_name) where user_id = auth.uid() and full_name = '';
  insert into public.user_roles(user_id, role, requested_name) values (auth.uid(), p_role, trim(p_name))
  on conflict (user_id, role) do update set status = 'waiting', requested_at = now(), requested_name = excluded.requested_name
    where user_roles.status = 'declined';
end $$;

create function public.decide_role(p_id uuid, p_approve boolean, p_person text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.user_roles; pid uuid;
begin
  if not public.has_role('core') then raise exception 'Only the core team can do this'; end if;
  select * into r from public.user_roles where id = p_id for update;
  if r.id is null then raise exception 'Request not found'; end if;
  if r.role = 'core' and not p_approve and r.status = 'approved' and
     (select count(*) from public.user_roles where role = 'core' and status = 'approved') = 1
  then raise exception 'At least one core login has to remain'; end if;
  update public.user_roles set status = case when p_approve then 'approved' else 'declined' end::public.request_status,
    decided_by = auth.uid(), decided_at = now() where id = p_id;
  -- Link the login to a name already on tabs or course lists, if core picked one.
  if p_approve and coalesce(p_person,'') <> '' then
    select id into pid from public.persons where display_name = p_person and removed_at is null and (user_id is null or user_id = r.user_id);
    if pid is null then raise exception 'That name is already linked to another login'; end if;
    update public.persons set user_id = null where user_id = r.user_id and id <> pid;
    update public.persons set user_id = r.user_id where id = pid;
  end if;
  perform public.log(case when p_approve then 'role approved' else 'role declined' end, r.role::text || ': ' || r.requested_name);
end $$;

-- Run once from the SQL editor, never from the site: select public.make_first_core('you@example.org');
create function public.make_first_core(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  if exists (select 1 from public.user_roles where role = 'core' and status = 'approved') then raise exception 'A core login already exists'; end if;
  select id into u from auth.users where lower(email) = lower(p_email);
  if u is null then raise exception 'Log in once with that email first'; end if;
  insert into public.user_roles(user_id, role, status, decided_at) values (u, 'core', 'approved', now())
  on conflict (user_id, role) do update set status = 'approved', decided_at = now();
end $$;

-- Tab import. The whole file goes in or nothing does. ------------------------
create function public.import_tab(p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare t uuid; d uuid; e uuid; pid uuid; r jsonb; k record; n text; i int; ids jsonb := '{}'; m jsonb := coalesce(p->'people','{}');
begin
  if not public.has_role('tab') then raise exception 'Only the tab team can load results'; end if;
  if jsonb_array_length(p->'rows') not between 4 and 4000 then raise exception 'Unexpected number of lines'; end if;
  -- Resolve every speaker: m maps the spelling in the file to an existing name, or to '' for a new person.
  for n in select distinct x from jsonb_array_elements(p->'rows') q, lateral (values (q->>'speaker1'),(q->>'speaker2')) v(x) loop
    if coalesce(trim(n),'') = '' then raise exception 'A speaker name is empty'; end if;
    pid := null;
    if coalesce(m->>n,'') <> '' then
      select id into pid from public.persons where display_name = m->>n and removed_at is null;
      if pid is null then raise exception 'Unknown person: %', m->>n; end if;
      insert into public.person_aliases(norm, person_id) values (lower(trim(n)), pid)
      on conflict (norm) do update set person_id = excluded.person_id;
    elsif m ? n then
      if exists (select 1 from public.persons where display_name = trim(n)) then
        raise exception 'There is already someone called %. Add something that tells them apart.', n; end if;
      insert into public.persons(display_name) values (trim(n)) returning id into pid;
    else
      raise exception 'Nobody confirmed who % is', n;
    end if;
    ids := ids || jsonb_build_object(n, pid);
  end loop;
  delete from public.tournaments where name = p->>'event';
  insert into public.tournaments(name, imported_by) values (p->>'event', auth.uid()) returning id into t;
  for k in select (q->>'round')::int as rnd, q->>'room' as room, count(*) as c, count(distinct q->>'motion') as mo,
      min(q->>'motion') as motion, max(q->>'judge') as judge
    from jsonb_array_elements(p->'rows') q group by 1, 2 loop
    if k.c <> 4 then raise exception 'Round %, %: needs four teams', k.rnd, k.room; end if;
    if k.mo <> 1 then raise exception 'Round %, %: more than one motion', k.rnd, k.room; end if;
    insert into public.debates(tournament_id, round, room, motion) values (t, k.rnd, k.room, k.motion) returning id into d;
    if coalesce(k.judge,'') not in ('','Not recorded') then insert into public.debate_judges values (d, k.judge); end if;
    for r in select q from jsonb_array_elements(p->'rows') q where (q->>'round')::int = k.rnd and q->>'room' = k.room loop
      insert into public.entries(debate_id, position, team, club, points)
        values (d, r->>'position', r->>'team', coalesce(r->>'club',''), (r->>'points')::int) returning id into e;
      for i in 1..2 loop
        insert into public.speeches values (e, i, (ids->>(r->>('speaker'||i)))::uuid, (r->>('score'||i))::numeric);
      end loop;
    end loop;
  end loop;
  -- Names left with nothing attached after replacing a file.
  delete from public.persons x where x.user_id is null and x.removed_at is null
    and not exists (select 1 from public.speeches s where s.person_id = x.id)
    and not exists (select 1 from public.enrolments q where q.person_id = x.id);
  perform public.log('tab loaded', p->>'event');
  return (select count(*) from public.debates where tournament_id = t);
end $$;

-- Sign-up: open to visitors, so it checks everything itself. -------------------
create function public.sign_up(p_event uuid, p_name text, p_email text, p_under_15 boolean, p_guardian text, p_note text, p_consent boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.events; taken int; st text := 'new'; re text := '^[^@\s]+@[^@\s]+\.[^@\s]+$';
begin
  if p_consent is not true then raise exception 'Consent is needed'; end if;
  if length(trim(coalesce(p_name,''))) not between 2 and 120 then raise exception 'Enter a full name'; end if;
  if length(coalesce(p_email,'')) > 200 or coalesce(p_email,'') !~ re then raise exception 'Check the email address'; end if;
  if p_under_15 and (coalesce(p_guardian,'') !~ re or lower(p_guardian) = lower(p_email)) then raise exception 'Add a parent or guardian''s email'; end if;
  select * into v from public.events where id = p_event and published and signup_open and coalesce(ends_on, starts_on) >= current_date for update;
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

create function public.decide_signup(p_id uuid, p_status text, p_guardian_ok boolean default false, p_course uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.signups; nm text; pid uuid; i int := 1;
begin
  if not public.has_role('core') then raise exception 'Only the core team can do this'; end if;
  select * into s from public.signups where id = p_id for update;
  if s.id is null then raise exception 'Sign-up not found'; end if;
  if p_guardian_ok and s.under_15 then update public.signups set guardian_confirmed_at = coalesce(guardian_confirmed_at, now()) where id = p_id returning * into s; end if;
  if p_status = 'accepted' and s.under_15 and s.guardian_confirmed_at is null then raise exception 'A parent or guardian has to agree first'; end if;
  if p_status = 'accepted' and s.status <> 'accepted' and p_course is not null then
    nm := s.full_name;
    while exists (select 1 from public.persons where display_name = nm) loop i := i + 1; nm := s.full_name || ' (' || i || ')'; end loop;
    insert into public.persons(display_name) values (nm) returning id into pid;
    insert into public.enrolments(course_id, person_id) values (p_course, pid);
  end if;
  update public.signups set status = p_status where id = p_id;
end $$;

create function public.set_stage(p_course uuid, p_person uuid, p_stage int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.has_role('core') or public.trains(p_course)) then raise exception 'Not your group'; end if;
  update public.enrolments set stage = p_stage where course_id = p_course and person_id = p_person;
end $$;

-- Alumni --------------------------------------------------------------------
create function public.alumni_directory() returns table (id uuid, name text, year int, field text, city text, email text, offers text[], asked boolean)
language sql stable security definer set search_path = '' as $$
  select a.user_id, p.full_name, a.debated_from, case when a.show_field then a.field else '' end, case when a.show_city then a.city else '' end,
    case when a.show_email then u.email::text else '' end, a.offers,
    exists (select 1 from public.alumni_requests r where r.from_user = (select auth.uid()) and r.to_user = a.user_id and r.status = 'waiting')
  from public.alumni_profiles a join public.profiles p using (user_id) join auth.users u on u.id = a.user_id
  where a.visible and public.has_role('member','debater','alum','core')
    and exists (select 1 from public.user_roles x where x.user_id = a.user_id and x.role = 'alum' and x.status = 'approved') $$;
create function public.ask_alum(p_to uuid, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.alumni_directory() d where d.id = p_to) or not public.has_role('member','debater','core') then raise exception 'Not available'; end if;
  if (select count(*) from public.alumni_requests where from_user = auth.uid() and created_at > now() - interval '1 day') >= 5 then raise exception 'Five requests a day is the limit'; end if;
  insert into public.alumni_requests(from_user, to_user, message) values (auth.uid(), p_to, trim(coalesce(p_message,''))) on conflict do nothing;
end $$;
create function public.my_alumni_requests() returns table (id uuid, from_name text, from_email text, message text, status public.request_status)
language sql stable security definer set search_path = '' as $$
  select r.id, p.full_name, case when r.status = 'approved' then u.email::text else '' end, r.message, r.status
  from public.alumni_requests r join public.profiles p on p.user_id = r.from_user join auth.users u on u.id = r.from_user
  where r.to_user = (select auth.uid()) order by r.created_at desc $$;
create function public.answer_request(p_id uuid, p_accept boolean) returns void
language sql security definer set search_path = '' as $$
  update public.alumni_requests set status = case when p_accept then 'approved' else 'declined' end::public.request_status
  where id = p_id and to_user = (select auth.uid()) and status = 'waiting' $$;

-- Data rights ---------------------------------------------------------------
create function public.my_data() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'account', (select jsonb_build_object('name', p.full_name, 'email', u.email, 'since', p.created_at) from public.profiles p join auth.users u on u.id = p.user_id where p.user_id = (select auth.uid())),
    'roles', (select jsonb_agg(jsonb_build_object('role', role, 'status', status)) from public.user_roles where user_id = (select auth.uid())),
    'consents', (select jsonb_agg(jsonb_build_object('kind', kind, 'given', given, 'at', at) order by at) from public.consents where user_id = (select auth.uid())),
    'signups', (select jsonb_agg(jsonb_build_object('event', e.title_en, 'status', s.status, 'at', s.created_at)) from public.signups s join public.events e on e.id = s.event_id join auth.users u on lower(u.email) = lower(s.email) where u.id = (select auth.uid())),
    'course', (select jsonb_agg(jsonb_build_object('group', c.name, 'stage', n.stage, 'weeks', (select jsonb_agg(a.week order by a.week) from public.attendance a where a.course_id = n.course_id and a.person_id = n.person_id))) from public.enrolments n join public.courses c on c.id = n.course_id where n.person_id = public.my_person()),
    'speeches', (select jsonb_agg(jsonb_build_object('tournament', t.name, 'round', d.round, 'motion', d.motion, 'score', s.score)) from public.speeches s join public.entries e on e.id = s.entry_id join public.debates d on d.id = e.debate_id join public.tournaments t on t.id = d.tournament_id where s.person_id = public.my_person()),
    'alumni', (select to_jsonb(a) from public.alumni_profiles a where a.user_id = (select auth.uid()))) $$;

-- Results stay, the name goes. The login and everything tied to it is deleted.
create function public.process_removal(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid; em text;
begin
  if not public.has_role('core') then raise exception 'Only the core team can do this'; end if;
  select user_id into u from public.removal_requests where id = p_id and status = 'waiting' for update;
  if u is null then raise exception 'Request not found'; end if;
  if u = auth.uid() then raise exception 'Another core member has to do this for you'; end if;
  select email into em from auth.users where id = u;
  delete from public.person_aliases where person_id in (select id from public.persons where user_id = u);
  delete from public.enrolments where person_id in (select id from public.persons where user_id = u);
  delete from public.signups where lower(email) = lower(em);
  update public.audit_log set detail = '' where detail like '%' || (select nullif(requested_name,'') from public.user_roles where user_id = u limit 1);
  update public.persons set display_name = 'Former member ' || left(id::text, 8), removed_at = now(), user_id = null where user_id = u;
  update public.removal_requests set status = 'done', done_at = now() where id = p_id;
  delete from auth.users where id = u;
  perform public.log('person removed');
end $$;

-- Permissions: start from nothing, then open what the site needs. -------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.events, public.news to anon;
grant select on all tables in schema public to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert, delete on public.attendance to authenticated;
grant insert, update, delete on public.courses, public.course_trainers, public.events, public.news, public.tasks, public.budget_areas, public.budget_items, public.alumni_profiles to authenticated;
grant insert (user_id, kind, given) on public.consents to authenticated;
grant insert (user_id) on public.removal_requests to authenticated;
grant execute on function public.has_role(public.app_role[]) to anon, authenticated;
grant execute on function public.my_person(), public.trains(uuid), public.trains_person(uuid), public.sees_debate(uuid), public.sees_entry(uuid), public.sees_speaker(uuid),
  public.request_role(public.app_role,text), public.decide_role(uuid,boolean,text), public.import_tab(jsonb), public.decide_signup(uuid,text,boolean,uuid), public.set_stage(uuid,uuid,int),
  public.alumni_directory(), public.ask_alum(uuid,text), public.my_alumni_requests(), public.answer_request(uuid,boolean), public.my_data(), public.process_removal(uuid) to authenticated;
grant execute on function public.sign_up(uuid,text,text,boolean,text,text,boolean) to anon, authenticated;
