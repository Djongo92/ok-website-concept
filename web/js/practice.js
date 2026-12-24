// The rules behind practice and team prep. No screens here (those are in app.js).
// Everything is kept in this browser. Two people sharing it for real would need the database.
const Practice = (() => {
  const DAY = 86400000;
  // Each topic: id, name in English and Serbian, then its motions.
  const TOPICS = [
    ['eco', 'Economics', 'Ekonomija', [
      ['This House would introduce a universal basic income', 'Ovaj dom bi uveo univerzalni osnovni dohodak'],
      ['This House would tax inheritance heavily', 'Ovaj dom bi uveo visok porez na nasledstvo'],
      ['This House prefers a four-day working week', 'Ovaj dom preferira četvorodnevnu radnu nedelju'],
      ['This House would cap the pay of company directors', 'Ovaj dom bi ograničio plate direktora kompanija']]],
    ['ir', 'International relations', 'Međunarodni odnosi', [
      ['This House would make development aid conditional on human rights', 'Ovaj dom bi uslovio razvojnu pomoć poštovanjem ljudskih prava'],
      ['This House regrets the use of economic sanctions', 'Ovaj dom žali zbog upotrebe ekonomskih sankcija'],
      ['This House would abolish the veto in the UN Security Council', 'Ovaj dom bi ukinuo pravo veta u Savetu bezbednosti UN'],
      ['This House believes small states should stay neutral', 'Ovaj dom veruje da male države treba da ostanu neutralne']]],
    ['law', 'Law and rights', 'Pravo i prava', [
      ['This House would televise criminal trials', 'Ovaj dom bi prenosio krivična suđenja na televiziji'],
      ['This House would abolish juries', 'Ovaj dom bi ukinuo porote'],
      ['This House would allow prisoners to vote', 'Ovaj dom bi dozvolio zatvorenicima da glasaju'],
      ['This House would ban anonymous accounts online', 'Ovaj dom bi zabranio anonimne naloge na internetu']]],
    ['edu', 'Society and education', 'Društvo i obrazovanje', [
      ['This House would abolish private schools', 'Ovaj dom bi ukinuo privatne škole'],
      ['This House would make volunteering compulsory for students', 'Ovaj dom bi uveo obavezno volontiranje za studente'],
      ['This House would make university free for everyone', 'Ovaj dom bi uveo besplatne fakultete za sve'],
      ['This House regrets the pressure to have a dream job', 'Ovaj dom žali zbog pritiska da posao iz snova mora da postoji']]],
    ['tech', 'Media and technology', 'Mediji i tehnologija', [
      ['This House would break up large technology companies', 'Ovaj dom bi podelio velike tehnološke kompanije'],
      ['This House would ban facial recognition in public places', 'Ovaj dom bi zabranio prepoznavanje lica na javnim mestima'],
      ['This House regrets the rise of influencers', 'Ovaj dom žali zbog uspona influensera'],
      ['This House would publicly fund local news', 'Ovaj dom bi javnim novcem finansirao lokalne vesti']]],
    ['env', 'Environment', 'Životna sredina', [
      ['This House would ban short flights where a train exists', 'Ovaj dom bi zabranio kratke letove tamo gde postoji voz'],
      ['This House supports nuclear energy', 'Ovaj dom podržava nuklearnu energiju'],
      ['This House would tax meat', 'Ovaj dom bi uveo porez na meso'],
      ['This House would close city centres to cars', 'Ovaj dom bi zatvorio centre gradova za automobile']]]
  ].map(([id, en, sr, motions]) => ({ id, t: [en, sr], motions }));
  // What feedback is usually about, with a short exercise for each.
  const SKILLS = [
    ['structure', 'Structure', 'Struktura', 'Say your three points in 20 seconds before each practice speech.', 'Pre svakog govora reci svoje tri tačke za 20 sekundi.'],
    ['analysis', 'Explaining why', 'Objašnjavanje zašto', 'Take one claim and answer “why?” four times in a row.', 'Uzmi jednu tvrdnju i četiri puta zaredom odgovori na „zašto?“.'],
    ['examples', 'Examples', 'Primeri', 'Find two real examples for one topic and say each in two sentences.', 'Nađi dva stvarna primera za jednu temu i reci svaki u dve rečenice.'],
    ['rebuttal', 'Answering the other side', 'Odgovaranje drugoj strani', 'Write the best argument against you, then answer it in 60 seconds.', 'Napiši najbolji argument protiv sebe, pa odgovori na njega za 60 sekundi.'],
    ['weighing', 'Comparing what matters more', 'Poređenje šta je važnije', 'End each point with “this matters more than theirs because…”.', 'Završi svaku tačku sa „ovo je važnije od njihovog jer…“.'],
    ['questions', 'Points of information', 'Pitanja tokom govora', 'Let your partner interrupt you three times, and answer each in ten seconds.', 'Neka te partner prekine tri puta, a ti svaki put odgovori za deset sekundi.'],
    ['timing', 'Timing', 'Vreme', 'Give the same speech in seven minutes, then in four.', 'Održi isti govor za sedam minuta, pa za četiri.'],
    ['delivery', 'Clear delivery', 'Jasan govor', 'Record one minute, listen once, and say it again slower.', 'Snimi jedan minut, preslušaj, pa ponovi sporije.']
  ].map(([id, en, sr, den, dsr]) => ({ id, t: [en, sr], drill: [den, dsr] }));
  const WEEKLY = { speeches: 2, topics: 1, debates: 1 }, HOT = 3;

  const topic = id => TOPICS.find(t => t.id === id), skill = id => SKILLS.find(x => x.id === id);
  const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') };
  const monday = now => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime() };
  // Whole calendar days until the competition. Rounding absorbs the hour lost or gained when clocks change.
  const daysLeft = (s, now) => Math.round((new Date(s.goal.date + 'T00:00') - new Date(iso(now) + 'T00:00')) / DAY);

  function empty(now = Date.now()) {
    return { v: 1, ids: 0, sample: false, me: 0, names: ['Mina', 'Luka'], goal: { name: 'Belgrade Open', date: iso(now + 42 * DAY) },
      topics: TOPICS.map((t, i) => ({ id: t.id, who: i % 2, read: [0, 0], notes: ['', ''] })), log: [] };
  }
  // Every entry in the log is a speech one person gave, or a debate the pair did together.
  function add(s, e, now = Date.now()) { s.log.unshift({ id: ++s.ids, at: now, ...e }); return s }
  // Notes in the example come in both languages. What people write themselves is plain text.
  function example(now = Date.now()) {
    const s = empty(now), m = (id, n) => topic(id).motions[n]; s.sample = true;
    s.topics[0].read[0] = now - 9 * DAY; s.topics[1].read[1] = now - 8 * DAY; s.topics[2].read[0] = now - 2 * DAY;
    s.topics[0].notes[0] = ['Who pays, who gains, and what people do differently because of it.', 'Ko plaća, ko dobija i šta ljudi zbog toga rade drugačije.'];
    add(s, { kind: 'speech', who: 1, motion: m('ir', 1), pos: 2, felt: 2, skill: 'weighing', note: '' }, now - 12 * DAY);
    add(s, { kind: 'debate', motion: m('eco', 1), pos: 3, place: 3, skill: 'weighing', note: ['Good points, but you never said why yours matter more.', 'Dobre tačke, ali niste rekli zašto su vaše važnije.'] }, now - 9 * DAY);
    add(s, { kind: 'speech', who: 0, motion: m('eco', 0), pos: 0, felt: 3, skill: 'timing', note: '' }, now - 8 * DAY);
    return add(s, { kind: 'debate', motion: m('law', 3), pos: 1, place: 2, skill: 'weighing', note: ['Compare with closing government, not only with opening.', 'Poredite se i sa drugom vladom, ne samo sa prvom.'] }, now - 3 * DAY);
  }
  // Anything that isn't a complete saved plan is ignored, so a damaged one can't break the app.
  const valid = s => !!s && s.v === 1 && Array.isArray(s.log) && Array.isArray(s.names) && s.names.length === 2 && !!s.goal && /^\d{4}-\d\d-\d\d$/.test(s.goal.date) && Array.isArray(s.topics) && s.topics.length === TOPICS.length && s.topics.every((t, i) => t.id === TOPICS[i].id && Array.isArray(t.read) && Array.isArray(t.notes));

  // The position this person has practised least. When level, the one that felt hardest.
  function nextPos(s, who, rnd = Math.random) {
    const v = [0, 1, 2, 3].map(p => { const l = s.log.filter(e => e.pos === p && (e.kind === 'debate' || e.who === who)), f = l.filter(e => e.felt); return { p, n: l.length, felt: f.length ? f.reduce((a, e) => a + e.felt, 0) / f.length : 2, r: rnd() } });
    return v.sort((a, b) => a.n - b.n || a.felt - b.felt || a.r - b.r)[0].p;
  }
  // A motion from the topic, or from any topic, that hasn't come up yet if there is one.
  function nextMotion(s, id, rnd = Math.random, not = null) {
    const all = (id ? [topic(id)] : TOPICS).flatMap(t => t.motions.map(m => ({ topic: t.id, m }))).filter(x => x.m !== not), used = new Set(s.log.map(e => e.motion && e.motion[0]));
    const fresh = all.filter(x => !used.has(x.m[0])), l = fresh.length ? fresh : all; return l[Math.floor(rnd() * l.length)];
  }
  function week(s, now = Date.now()) {
    const from = monday(now), l = s.log.filter(e => e.at >= from);
    return { speeches: [0, 1].map(w => l.filter(e => e.kind === 'speech' && e.who === w).length), topics: [0, 1].map(w => s.topics.filter(t => t.read[w] >= from).length), debates: l.filter(e => e.kind === 'debate').length };
  }
  // What keeps coming back in feedback. Three times or more goes to the top of the list.
  function focus(s) {
    return SKILLS.map(k => ({ ...k, n: s.log.filter(e => e.skill === k.id).length, last: s.log.find(e => e.skill === k.id && e.note) })).filter(k => k.n).sort((a, b) => b.n - a.n).map(k => ({ ...k, hot: k.n >= HOT }));
  }
  const reads = t => t.who === 2 ? [0, 1] : [t.who], done = t => reads(t).every(w => t.read[w]);
  // Topics still to read, spread evenly over the weeks that are left.
  function plan(s, now = Date.now()) {
    const d = daysLeft(s, now); if (d < 0) return [];
    const n = Math.max(1, Math.ceil(d / 7)), left = s.topics.filter(t => !done(t)), w = Array.from({ length: n }, () => []);
    left.forEach((t, i) => w[Math.floor(i * n / left.length)].push(t.id)); return w;
  }
  const gaps = s => s.topics.filter(t => !t.read[0] && !t.read[1]).map(t => t.id);
  // The one thing to suggest now.
  function next(s, now = Date.now()) {
    const w = week(s, now), k = focus(s)[0];
    if (daysLeft(s, now) < 0) return { go: 'team', t: ['The competition is over. Pick the next one.', 'Takmičenje je prošlo. Izaberi sledeće.'] };
    if (w.speeches[s.me] < WEEKLY.speeches) return { go: 'now', t: [`Give a practice speech, ${w.speeches[s.me]} of ${WEEKLY.speeches} this week`, `Održi govor za vežbu, ove nedelje ${w.speeches[s.me]} od ${WEEKLY.speeches}`] };
    const mine = s.topics.find(t => reads(t).includes(s.me) && !t.read[s.me]);
    if (w.topics[s.me] < WEEKLY.topics && mine) return { go: 'team', t: [`Read up on ${topic(mine.id).t[0].toLowerCase()}`, `Pročitaj nešto za temu: ${topic(mine.id).t[1].toLowerCase()}`] };
    if (w.debates < WEEKLY.debates) return { go: 'log', t: ['Do a practice debate together and write down the feedback', 'Odradite zajedno debatu za vežbu i zapišite komentare'] };
    return k ? { go: 'log', t: [`This week is done. For extra, work on: ${k.t[0].toLowerCase()}`, `Ova nedelja je gotova. Za još vežbe: ${k.t[1].toLowerCase()}`] } : { go: 'now', t: ['This week is done. Well done!', 'Ova nedelja je gotova. Bravo!'] };
  }
  return { TOPICS, SKILLS, WEEKLY, HOT, DAY, topic, skill, iso, monday, daysLeft, empty, example, valid, add, nextPos, nextMotion, week, focus, reads, done, plan, gaps, next };
})();
if (typeof module !== 'undefined') module.exports = Practice;
