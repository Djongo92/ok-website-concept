// Runs the real migration on an in-memory Postgres and checks who can do what.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const db = new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;`);
const migrations = new URL('../supabase/migrations/', import.meta.url);
for (const f of fs.readdirSync(migrations).sort()) await db.exec(fs.readFileSync(new URL(f, migrations), 'utf8'));

const U = {};
for (const n of ['core','core2','tab','trainer','debater','member','alum','new']) U[n] = (await db.query('insert into auth.users(email) values ($1) returning id', [n + '@example.org'])).rows[0].id;
// Run as somebody: switches to the database role the site uses.
async function as(who, sql, args = []) {
  return db.transaction(async t => {
    await t.query(`select set_config('test.uid', $1, true)`, [who ? U[who] : '']);
    await t.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
    return (await t.query(sql, args)).rows;
  });
}
const denied = (who, sql, args, re = /./) => assert.rejects(as(who, sql, args), re);
const tab = (event, over = {}) => ({ event, people: { 'Ana A': '', 'Bo B': '', 'Ceca C': '', 'Dado D': '', 'Eva E': '', 'Fića F': '', 'Goca G': '', 'Hana H': '' }, rows: ['OG','OO','CG','CO'].map((position, i) => ({ round: 1, room: 'Room 1', motion: 'THW test', position, team: 'T' + i, club: 'Ada', points: i, judge: 'Judge J', speaker1: ['Ana A','Ceca C','Eva E','Goca G'][i], speaker2: ['Bo B','Dado D','Fića F','Hana H'][i], score1: 75, score2: 74 })), ...over });

test('first core login works once, and only from the SQL editor', async () => {
  await denied('new', `select make_first_core('new@example.org')`, [], /permission denied/);
  await db.query(`select make_first_core('core@example.org')`);
  await assert.rejects(db.query(`select make_first_core('tab@example.org')`), /already exists/);
});
test('asking for a role gives nothing until core approves it', async () => {
  for (const r of ['tab','trainer','debater','member','alum']) await as(r, 'select request_role($1::app_role,$2)', [r, r + ' person']);
  await as('core2', `select request_role('core','Second core')`);
  await as('new', `select request_role('core','Sneaky')`);
  assert.equal((await as('new', 'select * from audit_log')).length, 0);
  await denied('new', `update user_roles set status='approved'`, [], /permission denied/);
  await denied('tab', 'select import_tab($1)', [tab('X')], /tab team/);
  const reqs = await as('core', `select id, role, requested_name from user_roles where status='waiting'`);
  for (const q of reqs) if (q.requested_name !== 'Sneaky') await as('core', 'select decide_role($1,true)', [q.id]);
  await denied('debater', 'select decide_role($1,true)', [reqs[0].id], /core team/);
});
test('tab import: checked, all or nothing, names confirmed', async () => {
  const bad = tab('Cup'); bad.rows[1].points = 0;
  await denied('tab', 'select import_tab($1)', [bad]);
  const un = tab('Cup'); delete un.people['Ana A'];
  await denied('tab', 'select import_tab($1)', [un], /Nobody confirmed/);
  assert.equal((await as('tab', 'select * from tournaments')).length, 0);
  assert.equal((await as('tab', 'select import_tab($1) n', [tab('Cup')]))[0].n, 1);
  const again = tab('Cup two'); again.rows[0].speaker1 = 'Anna A'; again.people = { ...Object.fromEntries(Object.keys(again.people).map(k => [k, k])), 'Anna A': 'Ana A' };
  await as('tab', 'select import_tab($1)', [again]);
  assert.equal((await as('tab', `select * from tab_rows where speaker1='Ana A'`)).length, 2);
  await as('tab', 'select import_tab($1)', [{ ...tab('Cup'), people: Object.fromEntries(Object.keys(tab('Cup').people).map(k => [k, k])) }]);
  assert.equal((await as('tab', 'select * from tab_rows')).length, 8);
});
test('judge names reach the tab team only', async () => {
  assert.equal((await as('tab', 'select judge from tab_rows'))[0].judge, 'Judge J');
  for (const w of ['core','trainer','debater','member']) { const r = await as(w, 'select judge from tab_rows'); assert.equal(r.length, 8); assert.ok(r.every(x => x.judge === null)); }
});
test('visitors and unapproved logins see no results or people', async () => {
  for (const t of ['tab_rows','persons','signups','user_roles','tasks']) await denied(null, `select * from ${t}`, [], /permission denied/);
  for (const t of ['tab_rows','persons','signups','tasks','budget_areas','course_people']) assert.equal((await as('new', `select * from ${t}`)).length, 0, t);
});
test('alumni see only debates they spoke in', async () => {
  assert.equal((await as('alum', 'select * from tab_rows')).length, 0);
  const id = (await as('core', `select id from user_roles where role='alum'`))[0].id;
  await as('core', `select decide_role($1,true,'Bo B')`, [id]);
  assert.equal((await as('alum', 'select * from tab_rows')).length, 8);
  await as('tab', 'select import_tab($1)', [tab('Other', { people: Object.fromEntries(['P1','P2','P3','P4','P5','P6','P7','P8'].map(k => [k, ''])), rows: tab('Other').rows.map((r, i) => ({ ...r, speaker1: 'P' + (i * 2 + 1), speaker2: 'P' + (i * 2 + 2) })) })]);
  assert.equal((await as('alum', 'select * from tab_rows')).length, 8);
  assert.equal((await as('debater', 'select * from tab_rows')).length, 12);
});
let ev, course;
test('sign-up: open events only, capacity, guardian for under 15', async () => {
  ev = (await as('core', `insert into events(kind,title_en,title_sr,starts_on,capacity,signup_open,published) values ('course','C','K',current_date+10,2,true,true) returning id`))[0].id;
  const hid = (await as('core', `insert into events(title_en,title_sr,starts_on,signup_open) values ('H','H',current_date+10,true) returning id`))[0].id;
  assert.equal((await as(null, 'select * from events')).length, 1);
  const s = 'select sign_up($1,$2,$3,$4,$5,$6,$7) s';
  await denied(null, s, [hid, 'Ana Test', 'a@x.rs', false, '', '', true], /closed/);
  await denied(null, s, [ev, 'Ana Test', 'a@x.rs', false, '', '', false], /Consent/);
  await denied(null, s, [ev, 'Kid Test', 'k@x.rs', true, '', '', true], /guardian/);
  assert.equal((await as(null, s, [ev, 'Kid Test', 'k@x.rs', true, 'mum@x.rs', '', true]))[0].s, 'new');
  assert.equal((await as(null, s, [ev, 'Member Person', 'member@example.org', false, '', '', true]))[0].s, 'new');
  assert.equal((await as(null, s, [ev, 'Late Person', 'l@x.rs', false, '', '', true]))[0].s, 'waitlist');
  await as(null, s, [ev, 'Late Again', 'L@x.rs', false, '', '', true]);
  assert.equal((await as('core', 'select * from signups')).length, 3);
  assert.equal((await as('trainer', 'select * from signups')).length, 0);
  await denied('member', `insert into events(title_en,title_sr,starts_on) values ('x','x',current_date)`);
  await denied(null, `insert into signups(event_id,full_name,email) values ($1,'x','x@x.rs')`, [ev], /permission denied/);
});
test('accepting an under-15 needs the guardian first', async () => {
  course = (await as('core', `insert into courses(name) values ('Ada') returning id`))[0].id;
  await as('core', 'insert into course_trainers values ($1,$2)', [course, U.trainer]);
  const [kid] = await as('core', `select id from signups where under_15`);
  await denied('core', `select decide_signup($1,'accepted',false,$2)`, [kid.id, course], /guardian/);
  await as('core', `select decide_signup($1,'accepted',true,$2)`, [kid.id, course]);
  const [m] = await as('core', `select id from signups where full_name='Member Person'`);
  await as('core', `select decide_signup($1,'accepted',false,$2)`, [m.id, course]);
  assert.equal((await as('trainer', 'select * from course_people')).length, 2);
  for (const w of ['debater','tab','member']) assert.equal((await as(w, 'select * from course_people')).length, 0, w);
  assert.equal((await as('debater', `select * from persons where display_name='Kid Test'`)).length, 0);
});
test('attendance: own group only, member sees own', async () => {
  const p = (await as('trainer', `select id from course_people where name='Member Person'`))[0].id;
  await as('trainer', 'insert into attendance values ($1,$2,1)', [course, p]);
  await denied('debater', 'insert into attendance values ($1,$2,2)', [course, p]);
  await denied('member', 'insert into attendance values ($1,$2,2)', [course, p]);
  await denied('debater', 'select set_stage($1,$2,4)', [course, p], /Not your group/);
  const id = (await as('core', `select id from user_roles where role='member'`))[0].id;
  await as('core', `select decide_role($1,true,'Member Person')`, [id]);
  assert.deepEqual((await as('member', 'select weeks from course_people'))[0].weeks, [1]);
});
test('budget is for core, tasks for the teams', async () => {
  await as('core', `insert into budget_areas(name,planned) values ('Travel',100)`);
  for (const w of ['tab','trainer','debater','alum']) assert.equal((await as(w, 'select * from budget_areas')).length, 0);
  await as('trainer', `insert into tasks(title) values ('Do it')`);
  assert.equal((await as('tab', 'select * from tasks')).length, 1);
  assert.equal((await as('debater', 'select * from tasks')).length, 0);
  await denied('debater', `insert into tasks(title) values ('x')`);
});
test('alumni choose what shows, and share an email only on accepting', async () => {
  await as('alum', `insert into alumni_profiles(user_id,visible,city,field,show_field,offers) values ($1,true,'Beč','Law',true,'{Mentoring}')`, [U.alum]);
  const [d] = await as('member', 'select * from alumni_directory()');
  assert.equal(d.city, ''); assert.equal(d.email, ''); assert.equal(d.field, 'Law');
  assert.equal((await as('trainer', 'select * from alumni_directory()')).length, 0);
  await as('member', `select ask_alum($1,'Hi')`, [U.alum]);
  let [q] = await as('alum', 'select * from my_alumni_requests()'); assert.equal(q.from_email, '');
  await as('debater', 'select answer_request($1,true)', [q.id]);
  assert.equal((await as('alum', 'select * from my_alumni_requests()'))[0].status, 'waiting');
  await as('alum', 'select answer_request($1,true)', [q.id]);
  assert.equal((await as('alum', 'select * from my_alumni_requests()'))[0].from_email, 'member@example.org');
});
test('consent history, own data, and removal', async () => {
  await as('member', `insert into consents(user_id,kind,given) values ($1,'photos',true)`, [U.member]);
  await denied('member', `insert into consents(user_id,kind,given) values ($1,'photos',true)`, [U.alum]);
  const mine = (await as('member', 'select my_data() d'))[0].d; assert.equal(mine.account.email, 'member@example.org'); assert.equal(mine.course.length, 1);
  await as('alum', 'insert into removal_requests(user_id) values ($1)', [U.alum]);
  const [r] = await as('core', `select id from removal_requests where status='waiting'`);
  await denied('tab', 'select process_removal($1)', [r.id], /core team/);
  await as('core', 'select process_removal($1)', [r.id]);
  assert.equal((await as('tab', `select * from tab_rows where speaker2='Bo B'`)).length, 0);
  assert.equal((await as('tab', `select * from tab_rows where speaker2 like 'Former member%'`)).length, 2);
  assert.equal((await db.query(`select * from auth.users where email='alum@example.org'`)).rows.length, 0);
});
test('articles: core writes, visitors see only published ones from their day on', async () => {
  const add = (t, pub, day, extra = '') => as('core', `insert into news(title_en,title_sr,published,published_on${extra && ',image,image_alt_en,image_alt_sr'}) values ('${t}','${t}',${pub},current_date+${day}${extra})`);
  await add('Out', true, -1); await add('Draft', false, -1); await add('Later', true, 5);
  assert.deepEqual((await as(null, 'select title_en from news')).map(x => x.title_en), ['Out']);
  assert.deepEqual((await as('member', 'select title_en from news')).map(x => x.title_en), ['Out']);
  assert.equal((await as('core', 'select * from news')).length, 3);
  for (const w of ['member', 'tab', null]) await denied(w, `insert into news(title_en,title_sr) values ('x','x')`);
  await denied('core', `insert into news(title_en,title_sr,image) values ('x','x','data:image/jpeg;base64,AA')`, [], /check/);
  await denied('core', `insert into news(title_en,title_sr,image,image_alt_en,image_alt_sr) values ('x','x','https://x.y/a.jpg','a','a')`, [], /check/);
  await add('Photo', true, 0, `,'data:image/jpeg;base64,AA','a','a'`);
});
test('repeating dates: sign-up stays open until the last time', async () => {
  const add = async (rep, until) => (await as('core', `insert into events(title_en,title_sr,starts_on,repeat,repeat_until,signup_open,published) values ('W','W',current_date-30,$1,${until},true,true) returning id`, [rep]))[0].id;
  const up = id => as(null, `select sign_up($1,'New Person','np@example.org',false,'','',true) s`, [id]);
  assert.equal((await up(await add('weekly', 'null')))[0].s, 'new'); assert.equal((await up(await add('weekly', 'current_date+7')))[0].s, 'new');
  await assert.rejects(up(await add('weekly', 'current_date-1')), /closed/); await assert.rejects(up(await add('', 'null')), /closed/);
  await denied('core', `insert into events(title_en,title_sr,starts_on,repeat) values ('x','x',current_date,'daily')`, [], /check/);
});
test('page texts: everyone reads them, only core changes them', async () => {
  await as('core', `insert into page_texts(key,en,sr) values ('home:abc1','Hi','Zdravo')`);
  assert.equal((await as(null, 'select * from page_texts')).length, 1);
  for (const w of ['member', 'trainer', 'tab', null]) { await denied(w, `insert into page_texts(key,en) values ('home:x','x')`); assert.equal((await as(w || 'member', `select en from page_texts`))[0].en, 'Hi') }
  await as('member', `update page_texts set en='Hacked'`).catch(() => {}); assert.equal((await as(null, 'select en from page_texts'))[0].en, 'Hi');
  await as('core', `delete from page_texts`); assert.equal((await as(null, 'select * from page_texts')).length, 0);
});
test('the last core login cannot be switched off', async () => {
  const c = await as('core', `select id from user_roles where role='core' and status='approved'`);
  await as('core', 'select decide_role($1,false)', [c.find(Boolean).id]).catch(() => {});
  const left = (await db.query(`select id,user_id from user_roles where role='core' and status='approved'`)).rows; assert.equal(left.length, 1);
  const who = left[0].user_id === U.core ? 'core' : 'core2';
  await denied(who, 'select decide_role($1,false)', [left[0].id], /remain/);
});
test('every table has access rules on', async () => {
  assert.equal((await db.query(`select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity`)).rows.length, 0);
});
