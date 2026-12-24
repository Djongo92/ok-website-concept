// The guide: a journey through the whole site that points at things on the real page.
// It starts by itself on a first visit to the website. After that it waits behind the button on every page.
// To change it, edit CHAPTERS. Each step has:
//   at:   what to point at. The first selector that is visible wins, and with none the card stands alone.
//   prep: (optional) gets the page ready, for example by opening a tab
//   t, d: heading and text, each in English and Serbian
(() => {
  // It describes the concept with its made-up data, so it stays off once a real database is connected.
  if (window.OK_CONFIG && OK_CONFIG.url) return;
  const all = s => [...document.querySelectorAll(s)], seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' };
  const find = list => { for (const s of list) { const e = all(s).find(seen); if (e) return e } return null };
  const press = s => { const e = all(s).find(seen); if (e && !e.disabled) e.click(); return !!e }, hash = h => () => { if (location.hash !== h) location.hash = h };
  const tab = k => () => { if (!all(`.tabs [data-k="${k}"][aria-current]`).length) press(`.tabs [data-k="${k}"]`) };
  const role = (r, k = 'now') => () => { if (!all(`.roles [data-k="${r}"][aria-pressed=true]`).length) { if (!press(`.roles [data-k="${r}"]`)) { const s = document.querySelector('#rolesel'); if (s && s.value !== r) { s.value = r; s.dispatchEvent(new Event('change', { bubbles: true })) } } } tab(k)() };
  const inside = v => () => { if (document.querySelector('#app')?.hidden) { press('#gate [data-r=core]'); press('#go') } if (v && !all(`#nav [data-go=${v}][aria-current]`).length) press(`#nav [data-go=${v}]`) };

  const CHAPTERS = [
    { id: 'site', page: 'site.html', t: ['The website', 'Sajt'], d: ['What visitors see', 'Šta vide posetioci'], steps: [
      { at: [], prep: hash('#home'), start: true, t: ['Welcome to the new OK website', 'Dobro došli na novi OK sajt'], d: ['It’s a proposal you can click through: a website, a members area and an app. Let’s walk through it together. You can stop at any point.', 'Ovo je predlog kroz koji možeš da prođeš: sajt, članski deo i aplikacija. Hajde da prođemo zajedno. Možeš da staneš kad god želiš.'] },
      { at: ['#lang'], prep: hash('#home'), t: ['Everything is in two languages', 'Sve je na dva jezika'], d: ['Switch whenever you like. The website, the members area and the app all remember your choice.', 'Promeni jezik kad god želiš. Sajt, članski deo i aplikacija pamte tvoj izbor.'] },
      { at: ['.sides'], prep: hash('#home'), t: ['Debate starts on the first screen', 'Debata počinje na prvom ekranu'], d: ['A visitor picks a side before reading anything about OK. Go on, pick one.', 'Posetilac bira stranu pre nego što išta pročita o OK. Hajde, izaberi.'] },
      { at: ['.stage'], prep: hash('#home'), t: ['How a debate runs', 'Kako teče debata'], d: ['For people who’ve never seen one. Tap a seat to see what that speaker does.', 'Za one koji je nikad nisu gledali. Dodirni mesto da vidiš šta radi taj govornik.'] },
      { at: ['#nav', '#menu'], prep: hash('#home'), t: ['The rest of the website', 'Ostatak sajta'], d: ['Courses, tournaments, schools, handbooks and projects. Most of the text comes from your current site, so check that it’s still true.', 'Kursevi, turniri, škole, priručnici i projekti. Većina teksta je sa vašeg sadašnjeg sajta, pa proverite da li je još tačan.'] },
      { at: ['#dates'], prep: hash('#dates'), t: ['Dates and sign-up', 'Termini i prijava'], d: ['People sign up for courses and tournaments here. Try the form: in this trial nothing is sent.', 'Ovde se ljudi prijavljuju za kurseve i turnire. Isprobaj prijavu: u ovoj probi se ništa ne šalje.'] }] },
    { id: 'members', page: 'portal.html', t: ['The members area', 'Članski deo'], d: ['For OK’s own people', 'Za ljude iz OK'], steps: [
      { at: ['.roles', '.login', '#role'], t: ['Six roles, six views', 'Šest uloga, šest pogleda'], d: ['Members, debaters, alumni, trainers, the tab team and the core team each see their own pages. All the data is invented.', 'Članovi, debateri, alumnisti, treneri, tab tim i uži tim vide svako svoje strane. Svi podaci su izmišljeni.'] },
      { at: ['#main .panel'], prep: inside('home'), t: ['The core team’s first screen', 'Prvi ekran užeg tima'], d: ['You’re in as the core team now. It opens with what needs attention, and each item can become a task.', 'Sada si u ulozi užeg tima. Prvo se vidi šta traži pažnju, a svaka stavka može da postane zadatak.'] },
      { at: ['#main .panel'], prep: inside('content'), t: ['You run the website from here', 'Odavde uređujete sajt'], d: ['Write articles with photos, plan dates that repeat and see a preview as you type. “Page texts” in the menu changes the wording on the website. In the trial, only you see it.', 'Piši članke sa fotografijama, dodaj termine koji se ponavljaju i gledaj kako izgleda dok pišeš. „Tekstovi na sajtu“ u meniju menjaju tekst na stranama. U probi to vidiš samo ti.'] },
      { at: ['#main .panel'], prep: inside('signups'), t: ['Sign-ups arrive here', 'Ovde stižu prijave'], d: ['Accept someone and put them in a course group. For anyone under 15, a parent has to agree first.', 'Prihvati prijavu i izaberi grupu na kursu. Za mlađe od 15 prvo mora da se saglasi roditelj.'] },
      { at: ['#role'], prep: inside(), t: ['See it as someone else', 'Pogledaj očima drugih'], d: ['Change the role to see what a debater or a trainer gets. Is anything missing, or visible to the wrong people?', 'Promeni ulogu da vidiš šta dobija debater ili trener. Da li nešto nedostaje ili nešto vide pogrešni ljudi?'] }] },
    { id: 'app', page: 'app.html?role=judge', t: ['A tournament', 'Turnir'], d: ['One round on everyone’s phone', 'Jedna runda na svim telefonima'], steps: [
      { at: ['.roles', '#rolesel'], prep: role('judge'), t: ['One tournament, many phones', 'Jedan turnir, mnogo telefona'], d: ['Pick who you are here. What one person does, the others see. You’re the judge now.', 'Ovde biraš ko si. Ono što jedna osoba uradi, vide i ostali. Sada si sudija.'] },
      { at: ['.next'], prep: role('judge'), t: ['Never lost', 'Uvek znaš šta sledi'], d: ['This box says whose turn it is. You can take that role, or let the app do the step for you.', 'Ovde piše ko je na redu. Možeš da preuzmeš tu ulogu ili da pustiš aplikaciju da uradi korak umesto tebe.'] },
      { at: ['#phone [data-a=step][data-k=ballot]', '.phone .view'], prep: role('judge'), t: ['A judge’s whole round', 'Cela runda za sudiju'], d: ['Room, timer, ballot and decision, in that order. The ballot won’t send if the places and scores don’t match.', 'Sala, vreme, balot i odluka, tim redom. Balot ne može da se pošalje ako se plasman i poeni ne slažu.'] },
      { at: ['#phone .rooms', '.phone .view'], prep: role('tab'), t: ['The tab team’s board', 'Tabla tab tima'], d: ['Every room at a glance. Late judges show up in red, and one tap reminds them.', 'Sve sale na jednom mestu. Sudije koje kasne su crvene i jednim dodirom im stiže podsetnik.'] },
      { at: ['#right'], prep: role('tab'), t: ['Behind the scenes', 'Iza kulisa'], d: ['Each action is listed here, with where it would go. Tabbycat would still keep the results.', 'Ovde je svaka radnja i kuda bi otišla. Rezultate bi i dalje čuvao Tabbycat.'] }] },
    { id: 'practice', page: 'app.html?role=home', t: ['Practice', 'Vežba'], d: ['For the weeks between tournaments', 'Za nedelje između turnira'], steps: [
      { at: ['#phone [data-a=pprep]', '.phone .view'], prep: role('home'), t: ['Practise on your own', 'Vežbaj individualno'], d: ['Get a motion and a position, prepare for 15 minutes and speak for seven. It goes into your log.', 'Dobiješ tezu i poziciju, spremaš se 15 minuta i govoriš sedam. Sve ide u tvoj dnevnik.'] },
      { at: ['#phone .c.teal', '#phone form', '.phone .view'], prep: role('home', 'team'), t: ['Prepare as a team', 'Spremajte se kao tim'], d: ['Two partners pick a competition, split the topics and get a plan for each week.', 'Dva partnera biraju takmičenje, dele teme i dobijaju plan za svaku nedelju.'] },
      { at: ['#phone .c.teal', '#phone form', '.phone .view'], prep: role('home', 'log'), t: ['Feedback that keeps coming back', 'Komentari koji se ponavljaju'], d: ['Write down what judges say. When the same thing comes up three times, it moves to the top with an exercise.', 'Zapisujte šta sudije kažu. Kad se isto ponovi tri puta, ide na vrh, uz vežbu.'] }] },
    { id: 'how', page: 'how.html', t: ['How it fits together', 'Kako je sve povezano'], d: ['What’s real, what isn’t, and your say', 'Šta je stvarno, šta nije i šta vi mislite'], steps: [
      { at: ['#map .scroll'], t: ['The whole thing in one picture', 'Sve na jednoj slici'], d: ['Three ways in, and where the data would live. Dashed lines aren’t connected yet.', 'Tri ulaza i mesto gde bi se čuvali podaci. Isprekidane linije još nisu povezane.'] },
      { at: ['#pick'], t: ['What happens when…', 'Šta se desi kada…'], d: ['Pick a situation and follow it step by step. Each step says whether it works already.', 'Izaberi situaciju i prati je korak po korak. Uz svaki korak piše da li već radi.'] },
      { at: ['.map .say'], t: ['Spotted something?', 'Nešto nije u redu?'], d: ['Every page has a link like this one. It opens a short form on GitHub.', 'Svaka strana ima ovakav link. Otvara kratak obrazac na GitHubu.'] },
      { at: ['#say ol'], t: ['Now it’s your turn', 'Sada ste vi na redu'], d: ['These are the things we need to hear from you. A message to whoever sent you the link is just as good.', 'Ovo su stvari koje treba da čujemo od vas. Može i poruka osobi koja vam je poslala link.'] }] }
  ];

  const KEY = 'ok-journey', store = (st, k, v) => { try { if (v === undefined) return JSON.parse(st.getItem(k)); if (v === null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)) } catch (e) {} return null };
  let mem = store(localStorage, KEY); if (!mem || !Array.isArray(mem.done)) mem = null;
  const done = () => (mem && mem.done) || [], hinted = () => (mem && mem.hinted) || [], remember = (id, hint) => { mem = { done: [...new Set([...done(), ...(id ? [id] : [])])], hinted: [...new Set([...hinted(), ...(hint ? [hint] : [])])] }; store(localStorage, KEY, mem) };
  const sr = () => document.documentElement.lang.startsWith('sr'), T = (en, s) => sr() ? s : en, P = x => x[sr() ? 1 : 0];
  const file = location.pathname.split('/').pop() || 'index.html', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at = null, target = null, panel = false, hello = null, timer = 0; // hello: a chapter to offer on a first look at its page, or 'bye'
  const STOPS = CHAPTERS.reduce((n, c) => n + c.steps.length, 0), stop0 = c => CHAPTERS.slice(0, CHAPTERS.indexOf(c)).reduce((n, x) => n + x.steps.length, 0);

  const css = document.createElement('style');
  css.textContent = `.tg,.tg *{box-sizing:border-box}.tg{--ti:#0c2b38;--ts:#f5c116;font:400 16px/1.45 "Instrument Sans",system-ui,sans-serif;color:var(--ti)}.tg h2{font:800 1.45rem/1.12 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.02em;margin:0;max-width:none;color:var(--ti)}.tg p{margin:0;max-width:none}.tg #tg-h:focus{outline:none}.tg button{font:inherit;color:inherit;cursor:pointer}.tg :focus-visible{outline:3px solid #17647f;outline-offset:2px;box-shadow:none}
.tg-open{position:fixed;right:18px;bottom:18px;z-index:80;min-height:52px;padding:0 20px 0 14px;border-radius:99px;border:3px solid var(--ti);background:var(--ts);color:var(--ti)!important;font-weight:700!important;display:flex;align-items:center;gap:9px;box-shadow:0 10px 26px -10px rgba(0,0,0,.6)}.tg-open svg{flex:none}.tg-call::before{content:"";position:absolute;inset:-3px;border-radius:99px;border:3px solid var(--ts);animation:tg-pulse 2.4s ease-out infinite}@keyframes tg-pulse{from{opacity:.9;transform:none}70%,to{opacity:0;transform:scale(1.18,1.5)}}@media (prefers-reduced-motion:reduce){.tg-call::before{animation:none;opacity:0}}
.tg-bar{display:grid;grid-auto-flow:column;gap:5px}.tg-bar i{height:7px;border-radius:4px;background:#d3e2e8;overflow:hidden}.tg-bar i::before{content:"";display:block;height:100%;width:var(--p);background:#17647f;border-radius:4px}
.tg-ring{position:fixed;z-index:81;pointer-events:none;border-radius:18px;outline:4px solid var(--ts);box-shadow:0 0 0 9999px rgba(12,43,56,.62)}.tg-dim{position:fixed;inset:0;z-index:81;pointer-events:none;background:rgba(12,43,56,.62)}
.tg-card{position:fixed;z-index:82;width:min(380px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;background:#fff;border-radius:22px;padding:20px 22px;display:grid;gap:10px;box-shadow:0 24px 60px -20px rgba(0,0,0,.6)}.tg-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px;color:#45606b}.tg-x{width:44px;height:44px;margin:-10px -12px -10px 0;border:0;background:none;display:grid;place-items:center}
.tg-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.tg-b{min-height:48px;padding:0 20px;border-radius:99px;border:2px solid var(--ti);background:#fff;font-weight:700!important}.tg-b.y{background:var(--ts);border-color:var(--ts);flex:1 1 auto}
.tg-list{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:8px}.tg-list button{width:100%;text-align:left;display:grid;grid-template-columns:30px minmax(0,1fr);gap:0 12px;align-items:center;min-height:60px;padding:9px 14px;border-radius:16px;border:2px solid transparent;background:#e9f1f4}.tg-list button:hover{border-color:var(--ti)}.tg-list i{grid-row:1/3;width:30px;height:30px;border-radius:50%;background:#fff;display:grid;place-items:center;font:800 1rem "Bricolage Grotesque",sans-serif}.tg-list .ok i{background:#1f6b45;color:#fff}.tg-list b{line-height:1.2}.tg-list span{font-size:15px;color:#45606b}
.tg [hidden]{display:none!important}@media (max-width:600px){.tg-open{right:12px;bottom:12px;min-height:48px;padding:0 16px 0 11px}}@media print{.tg{display:none!important}}`;
  document.head.append(css);
  const root = document.createElement('aside'); root.className = 'tg'; document.body.append(root);
  const X = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>';
  const FLAG = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/></svg>';
  const close = `<button class="tg-x" data-t="close" aria-label="`, chapter = () => CHAPTERS.find(c => c.id === at.ch);

  function draw(focus) {
    root.setAttribute('aria-label', T('Guide', 'Vodič'));
    const n = done().length, label = !n ? T('Show me around', 'Provedi me') : n < CHAPTERS.length ? T(`Keep going, ${n} of ${CHAPTERS.length}`, `Nastavi, ${n} od ${CHAPTERS.length}`) : T('Guide', 'Vodič');
    let h = at || panel ? '' : `<button class="tg-open ${n ? '' : 'tg-call'}" data-t="menu">${FLAG}${label}</button>`;
    if (at) {
      const c = chapter(), i = at.step, s = c.steps[i], last = i === c.steps.length - 1, n = CHAPTERS[CHAPTERS.indexOf(c) + 1];
      h += `<div class="${target ? 'tg-ring' : 'tg-dim'}"></div><div class="tg-card" role="dialog" aria-labelledby="tg-h" aria-describedby="tg-d"><div class="tg-bar" role="img" aria-label="${T(`Stop ${stop0(c) + i + 1} of ${STOPS}`, `Stanica ${stop0(c) + i + 1} od ${STOPS}`)}">${CHAPTERS.map(x => `<i style="--p:${x === c ? (i + 1) / c.steps.length * 100 : CHAPTERS.indexOf(x) < CHAPTERS.indexOf(c) || done().includes(x.id) ? 100 : 0}%"></i>`).join('')}</div><div class="tg-top"><span>${P(c.t)}, ${i + 1} ${T('of', 'od')} ${c.steps.length}</span>${close}${T('Close the guide', 'Zatvori vodič')}">${X}</button></div><h2 id="tg-h" tabindex="-1">${P(s.t)}</h2><p id="tg-d">${P(s.d)}</p><div class="tg-row">${i ? `<button class="tg-b" data-t="back">${T('Back', 'Nazad')}</button>` : s.start ? `<button class="tg-b" data-t="skip">${T('Skip for now', 'Preskoči za sada')}</button>` : ''}${last ? `<button class="tg-b" data-t="menu">${T('All chapters', 'Sva poglavlja')}</button>` : ''}<button class="tg-b y" data-t="next">${s.start ? T('Let’s go', 'Krećemo') : !last ? T('Next', 'Dalje') : n ? `${T('Next', 'Dalje')}: ${P(n.t)}` : T('Finish', 'Završi')}</button></div></div>`;
    } else if (panel) {
      const fin = done().length === CHAPTERS.length;
      h += `<div class="tg-dim" style="pointer-events:auto" data-t="close"></div><div class="tg-card tg-mid" role="dialog" aria-modal="true" aria-labelledby="tg-h"><div class="tg-top"><span>${T(`${done().length} of ${CHAPTERS.length} done`, `Pregledano ${done().length} od ${CHAPTERS.length}`)}</span>${close}${T('Close the guide', 'Zatvori vodič')}">${X}</button></div><h2 id="tg-h" tabindex="-1">${fin ? T('You’ve seen it all', 'Sve je pregledano') : T('Find your way around', 'Snađi se na sajtu')}</h2><p>${fin ? T('Thank you! Now tell us what you’d change, or open any chapter again.', 'Hvala! Sada nam reci šta treba menjati ili ponovo otvori bilo koje poglavlje.') : T('Follow the journey from the top, or jump to what interests you. You can use the page while the guide is open.', 'Kreni od početka ili pređi na ono što te zanima. Stranu možeš da koristiš dok je vodič otvoren.')}</p><ol class="tg-list">${CHAPTERS.map((c, i) => { const ok = done().includes(c.id); return `<li class="${ok ? 'ok' : ''}"><button data-t="chapter" data-id="${c.id}"><i>${ok ? '✓' : i + 1}</i><b>${P(c.t)}${ok ? `<span style="position:absolute;clip-path:inset(50%)">, ${T('done', 'pregledano')}</span>` : ''}</b><span>${P(c.d)}</span></button></li>` }).join('')}</ol></div>`;
    } else if (hello === 'bye') h += `<div class="tg-card tg-hello" role="region" aria-label="${T('Guide', 'Vodič')}"><h2>${T('No problem', 'Nema problema')}</h2><p>${T('Whenever you want a hand, press this button. It’s on every page.', 'Kad god ti zatreba pomoć, pritisni ovo dugme. Nalazi se na svakoj strani.')}</p><div class="tg-row"><button class="tg-b y" data-t="later">${T('Got it', 'Važi')}</button></div></div>`;
    else if (hello) h += `<div class="tg-card tg-hello" role="region" aria-label="${T('Guide', 'Vodič')}"><h2>${P(hello.t)}: ${T('first time here?', 'prvi put ovde?')}</h2><p>${T(`Let me point out ${hello.steps.length} things. It’s quick.`, `Pokazaću ti ${hello.steps.length} stvari. Kratko je.`)}</p><div class="tg-row"><button class="tg-b" data-t="later">${T('Not now', 'Ne sada')}</button><button class="tg-b y" data-t="chapter" data-id="${hello.id}">${T('Show me', 'Pokaži mi')}</button></div></div>`;
    root.innerHTML = h; place(); if (focus) (root.querySelector('#tg-h') || root.querySelector('.tg-hello .y') || root.querySelector('.tg-open'))?.focus({ preventScroll: true });
  }
  // Puts the ring around the target and the card beside it. On a phone the card sits at the bottom.
  function place() {
    const c = root.querySelector('.tg-card'); if (!c) return; const W = innerWidth, H = innerHeight, w = c.offsetWidth, h = c.offsetHeight, set = (x, y) => { c.style.left = Math.round(Math.max(14, Math.min(W - w - 14, x))) + 'px'; c.style.top = Math.round(Math.max(14, Math.min(H - h - 14, y))) + 'px' };
    if (c.classList.contains('tg-mid')) return set((W - w) / 2, (H - h) / 2);
    if (c.classList.contains('tg-hello')) return set(W - w - 18, H - h - 84);
    const ring = root.querySelector('.tg-ring'); if (!target || !ring) return set((W - w) / 2, W < 700 ? H - h - 14 : (H - h) / 2);
    const r = target.getBoundingClientRect(), g = 8, l = Math.max(4, r.left - g), t = Math.max(4, r.top - g), R = Math.min(W - 4, r.right + g), B = Math.min(H - 4, r.bottom + g);
    Object.assign(ring.style, { left: l + 'px', top: t + 'px', width: Math.max(0, R - l) + 'px', height: Math.max(0, B - t) + 'px' });
    if (W < 700) return set(14, H - h - 14);
    if (H - B > h + 28) return set((l + R - w) / 2, B + 16); if (t > h + 28) return set((l + R - w) / 2, t - h - 16);
    if (W - R > w + 28) return set(R + 16, (t + B - h) / 2); if (l > w + 28) return set(l - w - 16, (t + B - h) / 2); set(W - w - 24, H - h - 24);
  }
  // Brings the target into the part of the screen that the card leaves free.
  function reveal() {
    const box = root.querySelector('.tg-card'); document.body.style.paddingBottom = at && innerWidth < 700 && box ? box.offsetHeight + 28 + 'px' : ''; // so the last thing on a page can still scroll clear of the card
    if (!target) return; target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const c = root.querySelector('.tg-card'), top = 90, room = innerHeight - (innerWidth < 700 && c ? c.offsetHeight + 28 : 0) - top - 14, r = target.getBoundingClientRect(), want = r.height > room ? top : top + (room - r.height) / 2;
    if (Math.abs(r.top - want) > 24) scrollBy({ top: r.top - want, behavior: calm ? 'instant' : 'smooth' }); place();
  }
  function show(focus = true) {
    const c = chapter(), s = c.steps[at.step]; store(sessionStorage, KEY, at); panel = false; hello = null; if (s.prep) s.prep();
    // One frame later, because opening a page or a tab can redraw it.
    setTimeout(() => { if (!at || chapter().steps[at.step] !== s) return; target = find(s.at); draw(focus); reveal(); clearInterval(timer); timer = setInterval(follow, 120) }, 60);
  }
  // Pages redraw while people use them, so keep looking for the target.
  function follow() { if (!at) return; const t = find(chapter().steps[at.step].at); if (!!t !== !!target) { target = t; draw(false) } else { target = t; place() } }
  function open(id) {
    const c = CHAPTERS.find(x => x.id === id), [page, query = ''] = c.page.split('?'); remember(null, id); at = { ch: id, step: 0 }; store(sessionStorage, KEY, at);
    if (page === file && (!query || all('.roles').length)) show(); else location.href = c.page;
  }
  function stop() { document.body.style.paddingBottom = ''; at = target = null; panel = false; hello = null; clearInterval(timer); store(sessionStorage, KEY, null); if (!mem) remember(); draw(true) }
  const ACT = {
    menu() { document.body.style.paddingBottom = ''; at = target = null; clearInterval(timer); store(sessionStorage, KEY, null); hello = null; panel = true; draw(true) }, close: stop, later: stop,
    skip() { stop(); hello = 'bye'; draw(true) },
    chapter: b => open(b.dataset.id), back() { at.step--; show() },
    next() { const c = chapter(); if (at.step < c.steps.length - 1) { at.step++; return show() } remember(c.id, c.id); const n = CHAPTERS[CHAPTERS.indexOf(c) + 1]; if (n) open(n.id); else ACT.menu() }
  };
  root.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { e.stopPropagation(); ACT[b.dataset.t](b) } });
  document.addEventListener('click', e => { if (e.target.closest('[data-tour]')) ACT.menu() });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (at || panel || hello)) return at && !done().length ? ACT.skip() : stop();
    if (e.key === 'Tab' && panel) { const f = [...root.querySelectorAll('.tg-card button')], a = document.activeElement; if (e.shiftKey ? a === f[0] || !f.includes(a) : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus() } }
  });
  addEventListener('scroll', place, { passive: true, capture: true }); addEventListener('resize', place);
  new MutationObserver(() => draw(false)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  const go = () => {
    const was = store(sessionStorage, KEY), c = was && CHAPTERS.find(x => x.id === was.ch), asked = new URLSearchParams(location.search).has('tour');
    if (c && c.page.split('?')[0] === file && c.steps[was.step]) { at = was; return show() }
    if (was) store(sessionStorage, KEY, null);
    if (asked) return open('site');
    if (!mem && file === 'site.html') return open('site');
    // A first look at one of the other pages: offer its chapter once.
    const here = CHAPTERS.find(x => x.page.split('?')[0] === file && (file !== 'app.html' || (x.id === 'practice') === !!all('.roles [data-k=home][aria-pressed=true]').length));
    if (here && here.id !== 'site' && !done().includes(here.id) && !hinted().includes(here.id)) { hello = here; remember(null, here.id) }
    draw(false);
  };
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
