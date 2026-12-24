import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const P = new Function(readFileSync(new URL('../web/js/practice.js', import.meta.url), 'utf8') + ';return Practice')();
const NOW = new Date(2027, 1, 17, 12).getTime(); // a Wednesday
const speech = (who, pos, extra = {}) => ({ kind: 'speech', who, pos, felt: 2, skill: 'timing', note: '', motion: P.TOPICS[0].motions[0], ...extra });

test('every topic and skill has both languages and no motion repeats', () => {
  const all = P.TOPICS.flatMap(t => t.motions);
  assert.equal(new Set(all.map(m => m[0])).size, all.length);
  for (const x of [...all, ...P.TOPICS.map(t => t.t), ...P.SKILLS.map(k => k.t), ...P.SKILLS.map(k => k.drill)]) assert.ok(x.length === 2 && x[0] && x[1]);
});
test('a new plan and the example are valid, and damaged ones are refused', () => {
  assert.ok(P.valid(P.empty(NOW))); assert.ok(P.valid(JSON.parse(JSON.stringify(P.example(NOW)))));
  for (const bad of [null, {}, { ...P.empty(NOW), topics: [] }, { ...P.empty(NOW), goal: { name: 'x', date: 'soon' } }, { ...P.empty(NOW), names: ['one'] }]) assert.ok(!P.valid(bad));
});
test('days are counted by calendar, also across the clock change', () => {
  const s = P.empty(NOW); s.goal.date = '2027-04-01';
  assert.equal(P.daysLeft(s, new Date(2027, 2, 25, 23, 50).getTime()), 7);
  assert.equal(P.daysLeft(s, new Date(2027, 3, 1, 8).getTime()), 0);
  assert.equal(P.daysLeft(s, new Date(2027, 3, 2, 0, 5).getTime()), -1);
});
test('practice moves to the position used least, counting debates for both partners', () => {
  const s = P.empty(NOW); P.add(s, speech(0, 0), NOW); P.add(s, speech(0, 1), NOW); P.add(s, { kind: 'debate', pos: 2, skill: 'timing' }, NOW);
  assert.equal(P.nextPos(s, 0), 3); assert.notEqual(P.nextPos(s, 1), 2);
  P.add(s, speech(0, 3, { felt: 1 }), NOW); assert.equal(P.nextPos(s, 0), 3, 'level on count, so the hardest one');
});
test('motions come from the chosen topic and do not repeat until all were used', () => {
  const s = P.empty(NOW), seen = new Set();
  for (let i = 0; i < 4; i++) { const x = P.nextMotion(s, 'env'); assert.equal(x.topic, 'env'); assert.ok(!seen.has(x.m[0])); seen.add(x.m[0]); P.add(s, speech(0, 0, { motion: x.m }), NOW) }
  assert.equal(P.nextMotion(s, 'env').topic, 'env');
  const a = P.TOPICS[0].motions[0]; for (let i = 0; i < 50; i++) assert.notEqual(P.nextMotion(P.empty(NOW), 'eco', Math.random, a).m, a);
});
test('the week starts on Monday and counts each person separately', () => {
  const s = P.empty(NOW), mon = P.monday(NOW);
  assert.equal(new Date(mon).getDay(), 1); P.add(s, speech(0, 0), mon - 1); P.add(s, speech(0, 0), mon); P.add(s, speech(1, 0), NOW); s.topics[0].read[1] = NOW;
  assert.deepEqual(P.week(s, NOW), { speeches: [1, 1], topics: [0, 1], debates: 0 });
  assert.equal(P.monday(new Date(2027, 1, 21, 23).getTime()), mon, 'Sunday belongs to the same week');
});
test('feedback that comes back three times goes to the top', () => {
  const s = P.empty(NOW); P.add(s, speech(0, 0, { skill: 'rebuttal' }), NOW); P.add(s, speech(1, 0, { skill: 'examples' }), NOW); P.add(s, speech(0, 1, { skill: 'examples', note: 'More of them' }), NOW);
  assert.equal(P.focus(s)[0].id, 'examples'); assert.equal(P.focus(s)[0].hot, false);
  P.add(s, { kind: 'debate', pos: 1, skill: 'examples', note: '' }, NOW); assert.equal(P.focus(s)[0].hot, true); assert.equal(P.focus(s)[0].last.note, 'More of them');
});
test('unread topics are spread over the weeks left, each exactly once', () => {
  const s = P.empty(NOW);
  for (const days of [0, 1, 7, 8, 20, 42, 120]) { s.goal.date = P.iso(NOW + days * P.DAY); const w = P.plan(s, NOW); assert.equal(w.length, Math.max(1, Math.ceil(days / 7))); assert.deepEqual(w.flat(), s.topics.map(t => t.id)); assert.ok(Math.max(...w.map(x => x.length)) <= Math.ceil(6 / w.length)) }
  s.goal.date = P.iso(NOW - P.DAY); assert.deepEqual(P.plan(s, NOW), []);
  s.goal.date = P.iso(NOW + 14 * P.DAY); s.topics[0].read[0] = NOW; assert.ok(!P.plan(s, NOW).flat().includes('eco'));
  s.topics[1].who = 2; s.topics[1].read = [NOW, 0]; assert.ok(P.plan(s, NOW).flat().includes('ir'), 'both have to read it');
});
test('the suggestion follows the week: speeches, topic, debate, then done', () => {
  const s = P.empty(NOW); assert.match(P.next(s, NOW).t[0], /practice speech, 0 of 2/);
  P.add(s, speech(0, 0), NOW); P.add(s, speech(0, 1), NOW); assert.match(P.next(s, NOW).t[0], /Read up on economics/);
  s.topics[0].read[0] = NOW; assert.match(P.next(s, NOW).t[0], /debate together/);
  P.add(s, { kind: 'debate', pos: 0, skill: 'timing', note: '' }, NOW); assert.match(P.next(s, NOW).t[0], /week is done/);
  s.goal.date = '2027-01-01'; assert.match(P.next(s, NOW).t[0], /is over/);
});
