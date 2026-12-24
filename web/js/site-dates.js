// Dates, sign-up and articles on the website, and page texts changed in the members area.
(() => {
  let data = null, open = null, done = {}, failed = false;
  const box = document.getElementById('dates'), news = document.getElementById('newslist');
  const sr = () => document.documentElement.lang.startsWith('sr'), t = (e, s) => sr() ? s : e;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d + 'T12:00').toLocaleDateString(sr() ? 'sr-Latn-RS' : 'en-GB', o);
  // Places are entered once, in English. Add a Serbian name here when it differs.
  const PLACE = { Belgrade: 'Beograd', Ottawa: 'Otava' }, place = p => sr() && PLACE[p] || p;
  const ERR = { 'Sign-up is closed': 'Prijava je zatvorena.', 'Check the email address': 'Proveri imejl adresu.', 'Enter a full name': 'Upiši ime i prezime.', "Add a parent or guardian's email": 'Dodaj imejl roditelja ili staratelja, različit od svog.', 'Consent is needed': 'Potrebna je saglasnost.', 'Too many sign-ups at once. Try again in a minute.': 'Previše prijava odjednom. Probaj za minut.' };
  const form = e => `<form class="sform" data-event="${esc(e.id)}"><h3>${t('Sign up: ', 'Prijava: ')}${esc(sr() ? e.title_sr : e.title_en)}</h3>
    ${OKContent.live ? '' : `<p><b>${t('This is a trial form. Use made-up details; nothing is sent or saved.', 'Ovo je probni obrazac. Upiši izmišljene podatke, ništa se ne šalje i ne čuva.')}</b></p>`}
    <label class="half" for="su-name">${t('Full name', 'Ime i prezime')}<input id="su-name" name="name" required minlength="2" maxlength="120" autocomplete="name"></label>
    <label class="half" for="su-email">${t('Email', 'Imejl')}<input id="su-email" name="email" type="email" required maxlength="200" autocomplete="email"></label>
    <label class="check"><input type="checkbox" id="su-young" name="under15"> <span>${t('I’m under 15', 'Imam manje od 15 godina')}</span></label>
    <label for="su-guardian" id="su-g" hidden>${t('Parent or guardian’s email. We’ll ask them before confirming your place.', 'Imejl roditelja ili staratelja. Pitaćemo ih pre nego što potvrdimo mesto.')}<input id="su-guardian" name="guardian" type="email" maxlength="200"></label>
    <label for="su-note">${t('Anything we should know? (optional)', 'Nešto što treba da znamo? (nije obavezno)')}<textarea id="su-note" name="note" maxlength="500" rows="2"></textarea></label>
    <label class="check"><input type="checkbox" id="su-ok" name="consent" required> <span>${t('Open Communication may keep these details to organise this event. I can ask for them to be deleted at any time.', 'Otvorena komunikacija sme da čuva ove podatke radi organizacije ovog događaja. Mogu u svakom trenutku da tražim njihovo brisanje.')}</span></label>
    <p class="err" role="alert" hidden></p><div class="cta"><button class="btn">${t('Sign up', 'Prijavi se')}</button><button type="button" class="btn line" data-close>${t('Close', 'Zatvori')}</button></div></form>`;
  function draw() {
    if (failed) { box.innerHTML = `<p>${t('The dates couldn’t be loaded. Try again later or write to office@ok.org.rs.', 'Termini nisu učitani. Probaj kasnije ili piši na office@ok.org.rs.')}</p>`; return }
    if (!data) return;
    const R = OKRules, l = data.events.filter(e => e.published).map(e => ({ e, next: R.upcoming(e, R.today(), 1)[0] })).filter(x => x.next).sort((a, b) => a.next.from.localeCompare(b.next.from));
    const wd = d => new Date(d + 'T12:00').toLocaleDateString(sr() ? 'sr-Latn-RS' : 'en-GB', { weekday: 'long' }), often = { weekly: ['every week', 'svake nedelje'], biweekly: ['every two weeks', 'svake druge nedelje'], monthly: ['every month', 'svakog meseca'] };
    // "Belgrade, Wednesday at 18:00, every week"
    const line = ({ e, next }) => [esc(place(e.place)), e.repeat || e.time_of_day ? wd(next.from) + (e.time_of_day ? t(' at ', ' u ') + esc(e.time_of_day) : '') : '', e.repeat ? t(...often[e.repeat]) : '', next.to > next.from ? t('until ', 'do ') + day(next.to) : ''].filter(Boolean).join(', ');
    const tag = (x, en, s) => x.sample ? ` <span class="tag">${t(en, s)}</span>` : '';
    box.innerHTML = l.length ? `<div class="dates">${l.map(x => { const e = x.e; return `<div class="date"><time datetime="${esc(x.next.from)}">${day(x.next.from)}</time><div><h3 aria-level="2">${esc(sr() ? e.title_sr : e.title_en)}</h3><p>${esc(sr() ? e.info_sr : e.info_en)}</p><p>${line(x)}${tag(e, 'Sample date', 'Probni termin')}</p></div><div>${done[e.id] ? `<b>${done[e.id] === 'waitlist' ? t('You’re on the waiting list.', 'Na listi čekanja si.') : t('Received. We’ll write to you.', 'Primljeno. Javićemo ti se.')}</b>` : e.signup_open ? `<button class="btn" data-open="${esc(e.id)}">${t('Sign up', 'Prijavi se')}</button>` : /^https:\/\//.test(e.link || '') ? `<a class="btn line" href="${esc(e.link)}">${t('Find out more', 'Saznaj više')}</a>` : ''}</div></div>${open === String(e.id) ? form(e) : ''}` }).join('')}</div>` : `<p>${t('No dates right now. Write to office@ok.org.rs.', 'Trenutno nema termina. Piši na office@ok.org.rs.')}</p>`;
    const live = data.news.filter(n => R.status(n) === 'live').sort((a, b) => b.published_on.localeCompare(a.published_on)), title = n => sr() ? n.title_sr || n.title_en : n.title_en || n.title_sr, body = n => sr() ? n.body_sr || n.body_en : n.body_en || n.body_sr;
    news.innerHTML = live.map(n => `<a class="newscard${R.image(n.image) ? '' : ' plain'}" href="#article-${esc(n.id)}">${R.image(n.image) ? `<img src="${R.image(n.image)}" alt="" loading="lazy">` : ''}<div><h3>${esc(title(n))}</h3><p>${esc(R.excerpt(body(n)))}</p><span>${day(n.published_on)}${tag(n, 'Sample article', 'Probni članak')}</span></div></a>`).join('') || `<p>${t('No news yet.', 'Još nema vesti.')}</p>`;
    const id = (location.hash.match(/^#article-([\w-]+)$/) || [])[1], a = document.getElementById('article'); if (!id) return;
    const n = live.find(x => String(x.id) === id), back = `<a class="btn line" href="#dates">${t('All news and dates', 'Sve vesti i termini')}</a>`;
    a.innerHTML = n ? `<article><p>${day(n.published_on)}${tag(n, 'Sample article', 'Probni članak')}</p><h1>${esc(title(n))}</h1>${R.image(n.image) ? `<img src="${R.image(n.image)}" alt="${esc(sr() ? n.image_alt_sr : n.image_alt_en)}">` : ''}<div class="text">${R.format(body(n))}</div></article>${back}` : `<h1>${t('This article isn’t here', 'Ovog članka nema')}</h1><p>${t('It may have been taken down, or the address has a mistake in it.', 'Možda je uklonjen ili u adresi ima greške.')}</p>${back}`;
  }
  box.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) { open = o.dataset.open; draw(); document.getElementById('su-name').focus() } if (e.target.closest('[data-close]')) { open = null; draw() } });
  box.addEventListener('change', e => { if (e.target.id === 'su-young') { document.getElementById('su-g').hidden = !e.target.checked; document.getElementById('su-guardian').required = e.target.checked } });
  box.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), er = f.querySelector('.err'), b = f.querySelector('.btn'); b.disabled = true;
    try { done[f.dataset.event] = await OKContent.signUp({ ...d, event: f.dataset.event, under15: !!d.under15, consent: !!d.consent }); open = null; draw() }
    catch (x) { er.hidden = false; er.textContent = sr() ? ERR[x.message] || 'Nije uspelo. Probaj ponovo.' : x.message; b.disabled = false }
  });
  addEventListener('ok-lang', draw);
  addEventListener('hashchange', draw);
  OKContent.load().then(d => { data = d; OKRules.applyTexts(document, d.texts, sr()); draw() }, () => { failed = true; draw() });
})();
