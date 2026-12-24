// Practice and team prep screens for the app. The rules are in practice.js, the shared pieces come from app.js.
const PracticeScreens = h => {
  const { T, P, esc, btn, card, h1, h2, m, row, st, mmss, zone, prepTime, draw, toast, get, put, positions, extra } = h, KEY = 'ok-practice', $ = s => document.querySelector(s);
  let s = load(), topicId = '', solo = pick(), open = null, sheet = false, editing = false, sure = false;
  function load() { try { const x = JSON.parse(get(KEY)); if (Practice.valid(x)) return x } catch (e) {} return Practice.example() }
  const save = () => put(KEY, JSON.stringify(s));
  // Start from the newest copy, in case the partner's window changed it.
  const act = (fn, top) => { s = load(); fn(s); save(); draw(top) };
  function pick(not) { const x = Practice.nextMotion(s, topicId, Math.random, not); return { stage: 'pick', topic: x.topic, motion: x.m, pos: Practice.nextPos(s, s.me), sec: 0, run: false } }
  const text = x => esc(Array.isArray(x) ? P(x) : x);
  const name = w => esc(s.names[w]), tname = id => P(Practice.topic(id).t), other = () => 1 - s.me;
  const pos = p => P(positions[p]), ago = at => { const d = Math.round((new Date(Practice.iso(Date.now()) + 'T00:00') - new Date(Practice.iso(at) + 'T00:00')) / Practice.DAY); return d <= 0 ? T('Today', 'Danas') : d === 1 ? T('Yesterday', 'Juče') : T(`${d} days ago`, `Pre ${d} dana`) };
  const days = () => Practice.daysLeft(s, Date.now()), left = () => { const d = days(); return d < 0 ? T('Over', 'Prošlo') : d === 0 ? T('Today', 'Danas') : T(d === 1 ? '1 day to go' : `${d} days to go`, `Dana do takmičenja: ${d}`) };
  const who = () => `<div class="mins" role="group" aria-label="${T('Who’s practising', 'Ko vežba')}">${[0, 1].map(w => `<button data-a="pme" data-k="${w}" class="${s.me === w ? 'on' : ''}" aria-pressed="${s.me === w}">${name(w)}</button>`).join('')}</div>`;
  const options = (l, on) => l.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(on) ? ' selected' : ''}>${t}</option>`).join('');
  const skills = () => options(Practice.SKILLS.map(k => [k.id, P(k.t)]), '');
  const example = () => s.sample ? `<section class="c" style="background:#ffe3b0"><b>${T('This is an example, so you can see how it looks.', 'Ovo je primer, da vidiš kako izgleda.')}</b>${btn('pempty', T('Start your own', 'Počni svoj plan'), '', 'l s')}</section>` : '';
  const motion = () => card(m(`${tname(solo.topic)}. ${T('You’re', 'Ti si')} ${pos(solo.pos).toLowerCase().replace(/\.$/, '')}.`), `<b style="font-size:1.25rem;line-height:1.25">${esc(P(solo.motion))}</b>`);

  function now() {
    if (solo.stage === 'prep') return { dark: 1, h: `<h1>${T('Prepare', 'Pripremaj se')}</h1>${motion()}<div class="grow" style="display:grid;align-content:center;gap:6px"><div class="clock" data-psolo>${prepTime(solo.sec)}</div><p class="ctr">${T('Pen and paper, no internet, like at a tournament.', 'Papir i olovka, bez interneta, kao na turniru.')}</p></div><div class="g2">${btn('prun', solo.run ? T('Pause', 'Pauza') : T('Go on', 'Nastavi'), '', 'l')}${btn('pspeak', T('I’m ready', 'Spremno'))}</div>` };
    if (solo.stage === 'speak') { const z = zone(solo.sec); return { z: z[1], h: `<h1>${pos(solo.pos)}</h1>${motion()}<div class="grow" style="display:grid;align-content:center;gap:8px"><div class="clock" data-psolo>${mmss(solo.sec)}</div><p class="ctr"><b style="font-size:1.3rem">${P(z[0])}</b></p></div><div class="g2">${btn('prun', solo.run ? T('Pause', 'Pauza') : solo.sec ? T('Go on', 'Nastavi') : T('Start speaking', 'Počni govor'), '', solo.sec && !solo.run ? 'l' : '')}${btn('pdone', T('I’m done', 'Gotovo'), '', solo.sec && !solo.run ? '' : 'l')}</div>` } }
    if (solo.stage === 'log') return h1(T('How did it go?', 'Kako je bilo?')) + m(`${mmss(solo.sec)}, ${pos(solo.pos).toLowerCase()}`) + `<form class="c" data-f="pspeech"><fieldset style="border:0;display:grid;gap:8px"><legend style="font-weight:700;padding-bottom:6px">${T('It felt', 'Bilo je')}</legend>${[[3, 'Good', 'Dobro'], [2, 'All right', 'U redu'], [1, 'Hard', 'Teško']].map(([v, en, sr]) => `<label style="display:flex;gap:12px;align-items:center;min-height:44px"><input type="radio" name="felt" value="${v}" id="felt${v}"${v === 2 ? ' checked' : ''} style="width:22px;min-height:22px;height:22px">${T(en, sr)}</label>`).join('')}</fieldset><label class="f">${T('Work on next', 'Na čemu dalje da radiš')}<select name="skill" id="pskill">${skills()}</select></label><label class="f">${T('Note (optional)', 'Beleška (nije obavezno)')}<textarea name="note" id="pnote" maxlength="300"></textarea></label><button class="b">${T('Save to the log', 'Sačuvaj u dnevnik')}</button></form>` + btn('pcancel', T('Don’t save', 'Nemoj da čuvaš'), '', 'l');
    return who() + example() + `<label class="f">${T('Topic', 'Tema')}<select id="ptopic" data-ptopic>${options([['', T('Any topic', 'Bilo koja tema')], ...Practice.TOPICS.map(t => [t.id, P(t.t)])], topicId)}</select></label><section class="c" style="background:var(--sun)"><span>${tname(solo.topic)}</span><h1>${esc(P(solo.motion))}</h1>${btn('pmotion', T('Another motion', 'Druga teza'), '', 'l s')}</section>` + card(row(pos(solo.pos), solo.own ? T('Your pick', 'Tvoj izbor') : T('The position you’ve practised least', 'Pozicija koju najređe vežbaš'), btn('ppos', T('Change', 'Promeni'), '', 'l s'))) + `<div class="grow"></div>` + btn('pprep', T('Start 15 minutes of prep', 'Počni 15 minuta pripreme')) + btn('pspeak', T('Skip to the speech', 'Preskoči na govor'), '', 'l');
  }

  function team() {
    if (sheet) return summary();
    if (open) return detail(Practice.topic(open), s.topics.find(t => t.id === open));
    const w = Practice.week(s), plan = Practice.plan(s), gaps = Practice.gaps(s), W = Practice.WEEKLY;
    const bar = (label, n, max) => `<div class="bar" style="grid-template-columns:minmax(0,1fr) 96px 44px">${label}<span><i style="width:${Math.min(100, n / max * 100)}%"></i></span><b>${n} / ${max}</b></div>`;
    const form = `<form class="c" data-f="pgoal">${h1(T('Your competition', 'Vaše takmičenje'))}<label class="f">${T('Name', 'Naziv')}<input name="name" id="pg-n" required maxlength="80" value="${esc(s.goal.name)}"></label><label class="f">${T('First day', 'Prvi dan')}<input name="date" id="pg-d" type="date" required value="${s.goal.date}"></label><div class="g2">${[0, 1].map(i => `<label class="f">${i ? T('Partner two', 'Drugi partner') : T('Partner one', 'Prvi partner')}<input name="p${i}" id="pg-${i}" required maxlength="40" value="${name(i)}"></label>`).join('')}</div><button class="b">${T('Save', 'Sačuvaj')}</button></form>`;
    return who() + example() + (editing || days() < 0 ? form : `<section class="c teal"><span>${name(0)} ${T('and', 'i')} ${name(1)}</span><h1 style="font-size:2.1rem">${esc(s.goal.name)}</h1><span class="hot">${left()}</span>${btn('pedit', T('Change', 'Promeni'), '', 'l s')}</section>`)
      + card(h2(T('This week', 'Ove nedelje')), ...[0, 1].map(i => bar(`${name(i)}, ${T('speeches', 'govori')}`, w.speeches[i], W.speeches)), ...[0, 1].map(i => bar(`${name(i)}, ${T('topics', 'teme')}`, w.topics[i], W.topics)), bar(T('Debates together', 'Zajedničke debate'), w.debates, W.debates))
      + card(h2(T('Topics', 'Teme')), m(gaps.length ? T(`Neither of you has read: ${gaps.map(tname).join(', ').toLowerCase()}.`, `Niko još nije čitao: ${gaps.map(tname).join(', ').toLowerCase()}.`) : T('You’ve covered every topic between you.', 'Zajedno ste prešli sve teme.')), ...s.topics.map(t => row(tname(t.id), t.who === 2 ? T('Both of you', 'Oboje') : name(t.who), `<span style="flex:none;display:flex;gap:12px;align-items:center">${Practice.done(t) ? st(T('Read', 'Pročitano'), 'good') : ''}${btn('popen', T('Open', 'Otvori'), t.id, 'l s')}</span>`)))
      + (plan.flat().length ? card(h2(T('What to read when', 'Šta kada čitati')), ...plan.map((l, i) => l.length ? row(i ? T(`In ${i} ${i === 1 ? 'week' : 'weeks'}`, `Za ${i} ned.`) : T('This week', 'Ove nedelje'), '', `<b style="flex:0 1 60%;text-align:right">${l.map(tname).join(', ')}</b>`) : '')) : '')
      + btn('psheet', T('Your one-page summary', 'Vaš sažetak na jednoj strani'))
      + m(T('In this trial both partners share one browser. For real use, only the two of you would see this, and a coach if you invite one.', 'U ovoj probi oba partnera dele jedan pregledač. U pravoj verziji ovo biste videli samo vas dvoje, i trener ako ga pozovete.'))
      + (s.sample ? '' : btn('pwipe', sure ? T('Tap again to delete everything', 'Dodirni ponovo da obrišeš sve') : T('Delete this plan and log', 'Obriši plan i dnevnik'), '', 'l s'));
  }
  function detail(t, x) {
    const mine = Practice.reads(x).includes(s.me);
    return `<button class="b l s" data-a="popen" data-k="" style="align-self:flex-start">${T('Back', 'Nazad')}</button>` + h1(P(t.t)) + card(`<label class="f">${T('Who reads it', 'Ko čita')}<select id="pwho" data-pwho="${t.id}">${options([[0, name(0)], [1, name(1)], [2, T('Both of us', 'Oboje')]], x.who)}</select></label>`, ...Practice.reads(x).map(w => w === s.me ? `<button class="chk" data-a="pread" data-k="${t.id}" aria-pressed="${!!x.read[w]}">${T('I’ve read up on this', 'Pročitao/la sam')}</button>` : row(name(w), '', st(x.read[w] ? T('Read', 'Pročitano') : T('Not yet', 'Još ne'), x.read[w] ? 'good' : ''))), mine ? '' : m(T(`${name(other())} reads this one. You can still add notes.`, `Ovo čita ${name(other())}. I ti možeš da dodaš beleške.`)))
      + card(`<label class="f">${T('Your notes', 'Tvoje beleške')}<textarea id="pn-${t.id}" data-pnotes="${t.id}" maxlength="1500" style="min-height:150px">${text(x.notes[s.me])}</textarea></label>`, m(T('Saved as soon as you leave the box.', 'Čuva se čim izađeš iz polja.'))) + (x.notes[other()] ? card(h2(T(`${name(other())}’s notes`, `Beleške: ${name(other())}`)), `<p style="white-space:pre-line">${text(x.notes[other()])}</p>`) : '')
      + card(h2(T('Motions on this topic', 'Teze na ovu temu')), ...t.motions.map(q => row(esc(P(q)), '', ''))) + btn('ptrain', T('Practise this topic', 'Vežbaj ovu temu'), t.id);
  }
  function summary() {
    const f = Practice.focus(s).slice(0, 3), n = s.topics.filter(t => t.notes.some(Boolean));
    return `<div class="sheet">${h1(esc(s.goal.name))}${m(`${name(0)} ${T('and', 'i')} ${name(1)}`)}${h2(T('Remember', 'Zapamtite'))}${f.length ? f.map(k => `<p><b>${P(k.t)}.</b> ${k.last ? text(k.last.note) : P(k.drill)}</p>`).join('') : m(T('Save some feedback and it shows up here.', 'Sačuvajte komentare i pojaviće se ovde.'))}${h2(T('Notes by topic', 'Beleške po temama'))}${n.length ? n.map(t => `<div><h3>${tname(t.id)}</h3>${t.notes.filter(Boolean).map(x => `<p style="white-space:pre-line">${text(x)}</p>`).join('')}</div>`).join('') : m(T('Your topic notes show up here.', 'Ovde se pojavljuju beleške o temama.'))}</div>` + m(T('Read it on the way. In the debates, use pen and paper.', 'Pročitajte na putu. U debatama koristite papir i olovku.')) + btn('pprint', T('Print or save as PDF', 'Odštampaj ili sačuvaj kao PDF')) + btn('psheet', T('Back', 'Nazad'), '', 'l');
  }

  function log() {
    const f = Practice.focus(s), k = f[0];
    return h1(T('Log', 'Dnevnik')) + example() + (k ? `<section class="c ${k.hot ? 'teal' : ''}">${h2(k.hot ? T(`Work on this first: ${P(k.t).toLowerCase()}`, `Prvo radi na ovome: ${P(k.t).toLowerCase()}`) : T(`Comes up most: ${P(k.t).toLowerCase()}`, `Najčešće: ${P(k.t).toLowerCase()}`))}<p>${k.hot ? T(`It has come up ${k.n} times.`, `Pojavilo se ${k.n} puta.`) + ' ' : ''}${T('Try this:', 'Probaj ovo:')} ${P(k.drill)}</p></section>` : '')
      + `<form class="c" data-f="pdebate">${h2(T('Add a practice debate', 'Dodaj debatu za vežbu'))}<label class="f">${T('Motion (optional)', 'Teza (nije obavezno)')}<input name="motion" id="pd-m" maxlength="200"></label><div class="g2"><label class="f">${T('Position', 'Pozicija')}<select name="pos" id="pd-p">${options(positions.map((x, i) => [i, P(x)]), 0)}</select></label><label class="f">${T('Place', 'Mesto')}<select name="place" id="pd-l">${options([1, 2, 3, 4].map(n => [n, n]), 1)}</select></label></div><label class="f">${T('The judge’s main point was about', 'Glavni komentar sudije bio je')}<select name="skill" id="pd-s">${skills()}</select></label><label class="f">${T('What did they say?', 'Šta je rekao/la?')}<textarea name="note" id="pd-n" maxlength="300"></textarea></label><button class="b">${T('Add', 'Dodaj')}</button></form>`
      + (s.log.length ? card(h2(T('So far', 'Do sada')), ...s.log.map(e => row(e.kind === 'debate' ? T(`Debate together, place ${e.place}`, `Zajednička debata, ${e.place}. mesto`) : `${name(e.who)}, ${T('speech', 'govor')}`, `${ago(e.at)}, ${pos(e.pos).toLowerCase()}. ${P(Practice.skill(e.skill).t)}${e.note ? ': ' + text(e.note) : '.'}${e.motion ? `<br>${esc(P(e.motion))}` : ''}`, `<button class="b l s" data-a="pdel" data-k="${e.id}" aria-label="${T('Delete the entry from', 'Obriši unos')}: ${ago(e.at)}">${T('Delete', 'Obriši')}</button>`))) : m(T('Nothing here yet. Give a practice speech and it lands here.', 'Još nema ničega. Održi govor za vežbu i pojaviće se ovde.')));
  }

  const A = {
    pme(k) { act(x => { x.me = +k }); if (solo.stage === 'pick') { solo.pos = Practice.nextPos(s, s.me); solo.own = false; draw() } },
    pmotion() { solo = { ...pick(solo.motion), pos: solo.pos, own: solo.own }; draw() }, ppos() { solo.pos = (solo.pos + 1) % 4; solo.own = true; draw() },
    pprep() { solo = { ...solo, stage: 'prep', sec: 0, run: true, at: Date.now() }; draw(true) }, pspeak() { solo = { ...solo, stage: 'speak', sec: 0, run: false }; draw(true) },
    prun() { solo.run = !solo.run; solo.at = Date.now(); draw() }, pdone() { solo.run = false; solo.stage = 'log'; draw(true) }, pcancel() { solo = pick(); draw(true) },
    popen(k) { open = k || null; draw(true) }, pread(k) { act(x => { const t = x.topics.find(t => t.id === k); t.read[x.me] = t.read[x.me] ? 0 : Date.now() }) },
    ptrain(k) { topicId = k; open = null; solo = pick(); h.go('now') }, psheet() { sheet = !sheet; draw(true) }, pprint() { print() }, pedit() { editing = true; draw(true) },
    pempty() { const n = Practice.empty(); s = n; solo = pick(); save(); h.go('team'); editing = true; draw(true) },
    pwipe() { if (!sure) { sure = true; draw(); return } sure = false; s = Practice.empty(); save(); editing = true; draw(true) },
    pdel(k) { act(x => { x.log = x.log.filter(e => e.id !== +k) }) }
  };
  const F = {
    pspeech(v) { act(x => Practice.add(x, { kind: 'speech', who: x.me, motion: solo.motion, pos: solo.pos, secs: Math.round(solo.sec), felt: +v.felt, skill: v.skill, note: v.note.trim() })); solo = pick(); draw(true); toast(T('Saved to your log.', 'Sačuvano u dnevnik.')) },
    pdebate(v) { const q = v.motion.trim(); act(x => Practice.add(x, { kind: 'debate', motion: q ? [q, q] : null, pos: +v.pos, place: +v.place, skill: v.skill, note: v.note.trim() }), true); toast(T('Debate added.', 'Debata je dodata.')) },
    pgoal(v) { if (!v.name.trim() || !v.p0.trim() || !v.p1.trim()) return; editing = false; act(x => { x.goal = { name: v.name.trim(), date: v.date }; x.names = [v.p0.trim(), v.p1.trim()] }, true); if (days() < 0) toast(T('That day has passed. Pick a later one.', 'Taj dan je prošao. Izaberi kasniji.')) }
  };
  // Saved without redrawing, so nothing jumps while someone is typing.
  function change(e) {
    const d = e.dataset;
    if ('ptopic' in d) { topicId = e.value; solo = pick(); draw() }
    if (d.pwho) act(x => { x.topics.find(t => t.id === d.pwho).who = +e.value });
    if (d.pnotes) { s = load(); s.topics.find(t => t.id === d.pnotes).notes[s.me] = e.value.trim(); save() }
  }
  const n = () => Practice.next(s, Date.now());
  return {
    screens: { tabs: [['now', 'Practise', 'Vežbaj'], ['team', 'Team', 'Tim'], ['log', 'Log', 'Dnevnik'], ['learn', 'Learn', 'Nauči']], now, team, log, learn: extra },
    actions: A, forms: F, change, KEY, reload() { s = load(); draw() }, status: left,
    // The running clock, for app.js to move along: [state, selector, how to write it].
    clock: () => [solo, '[data-psolo]', solo.stage === 'prep' ? prepTime : mmss],
    prepOver() { if (solo.stage === 'prep' && solo.sec >= 900) { solo = { ...solo, stage: 'speak', sec: 0, run: false }; draw(true); toast(T('Prep is over. Time to speak.', 'Priprema je gotova. Vreme je za govor.')) } },
    leave() { open = null; sheet = false; editing = false; sure = false },
    next: () => { const x = n(); return `<span>${T('What to do next', 'Šta dalje')}: ${name(s.me)}</span><b>${P(x.t)}</b><div>${btn('go', T('Take me there', 'Vodi me tamo'), x.go, 'l s')}</div>` },
    aside: () => `<h2>${T('Trial or real?', 'Proba ili stvarno?')}</h2><ul class="log">${[[T('Works now', 'Radi sada'), T('Practice, the log, topics and the weekly plan. You can use them for your own practice, and they stay in this browser.', 'Vežba, dnevnik, teme i nedeljni plan. Možeš da ih koristiš za svoju vežbu, a ostaju u ovom pregledaču.')], [T('Needs the database', 'Čeka bazu'), T('Two partners on two phones, and inviting a coach.', 'Dva partnera na dva telefona i pozivanje trenera.')], [T('Not built yet', 'Još nije napravljeno'), T('Using your tournament results to choose what to practise, and finding someone to practise with.', 'Izbor vežbe prema rezultatima sa turnira i traženje nekoga za vežbu.')]].map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`
  };
};
