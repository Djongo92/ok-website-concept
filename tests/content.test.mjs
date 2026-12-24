import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const window = {}; new Function('window', readFileSync(new URL('../web/js/content-rules.js', import.meta.url), 'utf8'))(window);
const R = window.OKRules;

test('articles turn into the few allowed tags', () => {
  assert.equal(R.format('One\ntwo\n\n## Head\n- a\n- **b**\nafter'), '<p>One<br>two</p><h2>Head</h2><ul><li>a</li><li><b>b</b></li></ul><p>after</p>');
  assert.equal(R.format('See [the site](https://ok.org.rs/a?b=1&c=2).'), '<p>See <a href="https://ok.org.rs/a?b=1&amp;c=2" target="_blank" rel="noopener">the site</a>.</p>');
  assert.equal(R.format(''), ''); assert.equal(R.format('x\r\n\r\ny'), '<p>x</p><p>y</p>'); assert.equal(R.format('## T', 3), '<h3>T</h3>');
});
test('nothing typed into an article can run or add its own tags', () => {
  for (const bad of ['<script>x</script>', '<img src=x onerror=alert(1)>', '[x](javascript:alert(1))', '[x](https://a" onclick="y)', '**<b onclick=x>**', '## <svg onload=x>', '- <a href=x>', '[<i>](https://a.b)', "[x](https://a.b/'onclick='y)"]) {
    const h = R.format(bad); const tags = h.match(/<[^>]*>/g) || [];
    for (const t of tags) assert.match(t, /^<(\/?(p|b|h2|ul|li|a)|br|a href="https:\/\/[^"<>\s]+" target="_blank" rel="noopener")>$/, bad + ' gave ' + t);
  }
});
test('excerpts are plain text cut at a word', () => {
  assert.equal(R.excerpt('## Hi\n**bold** and [link](https://a.b)\n- item'), 'bold and link'); assert.equal(R.excerpt('## Hi\n- item'), 'Hi item');
  const e = R.excerpt('word '.repeat(80), 40); assert.ok(e.length <= 41 && e.endsWith('word…')); assert.ok(R.excerpt('a'.repeat(500), 40).length <= 41);
});
test('only our own photos are shown', () => {
  assert.ok(R.image('data:image/jpeg;base64,AAAA')); assert.ok(R.image('images/p05.jpg'));
  for (const bad of ['', null, 'https://x.y/a.jpg', 'data:image/svg+xml;base64,AAAA', 'images/../a.jpg', 'images/a.jpg" onerror="x', 'data:image/jpeg;base64,AA"x']) assert.equal(R.image(bad), '');
});
test('one-off dates stay until their last day', () => {
  const e = { starts_on: '2027-05-15', ends_on: '2027-05-16' };
  assert.equal(R.upcoming(e, '2027-05-16').length, 1); assert.equal(R.upcoming(e, '2027-05-17').length, 0);
});
test('weekly dates keep their weekday across the clock change and stop at the last date', () => {
  const e = { starts_on: '2027-03-17', repeat: 'weekly', repeat_until: '2027-04-07' };
  assert.deepEqual(R.upcoming(e, '2027-01-01').map(x => x.from), ['2027-03-17', '2027-03-24', '2027-03-31', '2027-04-07']);
  assert.deepEqual(R.upcoming(e, '2027-03-25').map(x => x.from), ['2027-03-31', '2027-04-07']); assert.equal(R.upcoming(e, '2027-04-08').length, 0);
  assert.deepEqual(R.upcoming({ ...e, repeat: 'biweekly' }, '2027-01-01').map(x => x.from), ['2027-03-17', '2027-03-31']);
});
test('a cancelled date is left out and the next one takes its place', () => {
  const e = { starts_on: '2027-02-03', repeat: 'weekly', skip: ['2027-02-10'] };
  assert.deepEqual(R.upcoming(e, '2027-02-04', 2).map(x => x.from), ['2027-02-17', '2027-02-24']);
});
test('monthly dates on the 31st use the last day of short months, and come back', () => {
  assert.deepEqual(R.upcoming({ starts_on: '2027-12-31', repeat: 'monthly' }, '2027-12-01', 4).map(x => x.from), ['2027-12-31', '2028-01-31', '2028-02-29', '2028-03-31']);
});
test('a repeating date that lasts two days is shown until its second day', () => {
  assert.deepEqual(R.upcoming({ starts_on: '2027-02-06', ends_on: '2027-02-07', repeat: 'weekly' }, '2027-02-14', 1), [{ from: '2027-02-13', to: '2027-02-14' }]);
});
test('an old weekly date still finds its next time', () => {
  assert.equal(R.upcoming({ starts_on: '2015-01-07', repeat: 'weekly' }, '2027-02-04', 1)[0].from, '2027-02-10');
});
test('impossible dates are refused', () => {
  const e = { starts_on: '2027-02-03' };
  assert.equal(R.dateProblem(e), null); assert.match(R.dateProblem({ ...e, ends_on: '2027-02-01' }), /end/); assert.match(R.dateProblem({ ...e, repeat: 'weekly', repeat_until: '2027-01-01' }), /last date/);
  assert.match(R.dateProblem({ ...e, repeat: 'weekly', ends_on: '2027-02-10' }), /before the next/); assert.equal(R.dateProblem({ ...e, repeat: 'weekly', ends_on: '2027-02-09' }), null);
});
test('drafts, scheduled and live articles', () => {
  assert.equal(R.status({ published: false, published_on: '2020-01-01' }, '2027-01-01'), 'draft'); assert.equal(R.status({ published: true, published_on: '2027-01-02' }, '2027-01-01'), 'scheduled'); assert.equal(R.status({ published: true, published_on: '2027-01-01' }, '2027-01-01'), 'live');
});
test('a text keeps its key when only the spacing changes', () => {
  assert.equal(R.key('home', ' A  b\n c'), R.key('home', 'A b c')); assert.notEqual(R.key('home', 'A'), R.key('about', 'A')); assert.notEqual(R.key('home', 'A'), R.key('home', 'B'));
});
