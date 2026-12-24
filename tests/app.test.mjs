import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const Demo = new Function(readFileSync(new URL('../web/js/app-demo.js', import.meta.url), 'utf8') + ';return Demo')();
const arriveAll = s => { while (Demo.arrive(s)); return s };
const good = s => Demo.makeBallot(s, Demo.mine(s).teams);

test('a whole tournament can be played by always doing the next step', () => {
  const s = Demo.fresh(); let n = 0;
  while (s.phase !== 'released') {
    assert.ok(++n < 200, 'stuck in ' + s.phase + ' round ' + s.round);
    const x = Demo.next(s); if (x.run) { assert.ok(x.role); x.run(s) } arriveAll(s);
  }
  assert.equal(s.round, 5); assert.equal(Demo.breaking(s).length, 8);
  assert.ok(Demo.standings(s).every(t => t.done === 5));
  assert.equal(Demo.standings(s).reduce((a, t) => a + t.pts, 0), 5 * 8 * 6);
});
test('every draw uses each team and judge once and keeps Aleksa with Dunav A', () => {
  const s = Demo.fresh();
  while (s.phase !== 'released') {
    assert.equal(new Set(s.rooms.flatMap(x => x.teams)).size, 32); assert.equal(new Set(s.rooms.map(x => x.judge)).size, 8);
    assert.equal(Demo.mine(s).judge, 'Aleksa'); Demo.next(s).run?.(s); arriveAll(s);
  }
});
test('no judge is left with their own club once panels are fixed', () => {
  const s = Demo.fresh();
  while (s.round < 5 || s.phase !== 'over') { if (s.phase === 'panels') assert.ok(!Demo.fixPanels(s).rooms.some(Demo.conflict)); Demo.next(s).run?.(s); arriveAll(s) }
});
test('made-up ballots are always valid', () => {
  const s = Demo.fresh(); for (let i = 0; i < 500; i++) { const t = Demo.rounds(s).flat()[i % 24].teams; assert.equal(Demo.problem(Demo.makeBallot(s, t), t), null) }
});
test('a wrong ballot is refused', () => {
  const s = Demo.startDebate(Demo.fresh()), b = good(s), t = Demo.mine(s).teams;
  assert.match(Demo.problem({ ...b, rank: [1, 1, 2, 3] }, t)[0], /share a place/);
  assert.match(Demo.problem({ ...b, scores: [[75, 75], [75, 75], [75, 75], [75, 75]] }, t)[0], /lower total/);
  assert.match(Demo.problem({ ...b, scores: [[40, 75], [75, 75], [75, 75], [75, 75]] }, t)[0], /50 to 100/);
  Demo.sendBallot(s, { ...b, rank: [1, 1, 2, 3] }); assert.equal(Demo.mine(s).st, 'waiting');
});
test('scores count only once the tab team confirms, and a fix goes back to the judge', () => {
  const s = Demo.startDebate(Demo.fresh()), pts = () => Demo.standings(s).find(t => t.i === 0).pts, before = pts(), b = good(s), room = Demo.mine(s).room;
  Demo.sendBallot(s, b); assert.equal(pts(), before);
  Demo.askFix(s, room); assert.equal(Demo.mine(s).st, 'fix'); assert.deepEqual(s.draft, b);
  Demo.sendBallot(s, b); Demo.confirm(s, room); assert.equal(pts(), before + 4 - b.rank[Demo.mine(s).teams.indexOf(0)]);
});
test('the late room waits for a reminder and the next round waits for every ballot', () => {
  const s = Demo.startDebate(Demo.fresh()); arriveAll(s);
  const late = s.rooms.find(x => x.st === 'late'); assert.equal(late.judge, 'Goran');
  Demo.drawNext(s); assert.equal(s.round, 3);
  Demo.remind(s, late.room); arriveAll(s); assert.equal(late.st, 'in');
});
test('a team rates its judge once a round, and only after the ballot is in', () => {
  const s = Demo.startDebate(Demo.fresh()), n = s.ratings.length;
  Demo.rate(s, 4); assert.equal(s.ratings.length, n);
  Demo.sendBallot(s, good(s)); Demo.rate(s, 4); Demo.rate(s, 1); assert.equal(s.ratings.length, n + 1);
});
test('steps cannot be taken out of order', () => {
  const s = Demo.fresh(); for (const f of ['approvePanels', 'releaseDraw', 'releaseMotion', 'drawNext', 'announceBreak', 'releaseTab']) { Demo[f](s); assert.equal(s.phase, 'prep') }
  assert.equal(s.motions[3].out, false);
});
