// The "Dates and sign-up" page on the website.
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
    const today = new Date().toISOString().slice(0, 10), l = data.events.filter(e => e.published && (e.ends_on || e.starts_on) >= today).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
    box.innerHTML = l.length ? `<div class="dates">${l.map(e => `<div class="date"><time datetime="${esc(e.starts_on)}">${day(e.starts_on)}</time><div><h3 aria-level="2">${esc(sr() ? e.title_sr : e.title_en)}</h3><p>${esc(sr() ? e.info_sr : e.info_en)}</p><p>${esc(place(e.place))}${e.ends_on ? (e.place ? ', ' : '') + t('until ', 'do ') + day(e.ends_on) : ''} ${e.sample ? `<span class="tag">${t('Sample date', 'Probni termin')}</span>` : ''}</p></div><div>${done[e.id] ? `<b>${done[e.id] === 'waitlist' ? t('You’re on the waiting list.', 'Na listi čekanja si.') : t('Received. We’ll write to you.', 'Primljeno. Javićemo ti se.')}</b>` : e.signup_open ? `<button class="btn" data-open="${esc(e.id)}">${t('Sign up', 'Prijavi se')}</button>` : /^https:\/\//.test(e.link || '') ? `<a class="btn line" href="${esc(e.link)}">${t('Find out more', 'Saznaj više')}</a>` : ''}</div></div>${open === String(e.id) ? form(e) : ''}`).join('')}</div>` : `<p>${t('No dates right now. Write to office@ok.org.rs.', 'Trenutno nema termina. Piši na office@ok.org.rs.')}</p>`;
    news.innerHTML = data.news.filter(n => n.published).sort((a, b) => b.published_on.localeCompare(a.published_on)).map(n => `<div class="row"><b>${day(n.published_on)}</b><div><h3>${esc(sr() ? n.title_sr : n.title_en)}</h3><p>${esc(sr() ? n.body_sr : n.body_en)}</p></div></div>`).join('') || `<p>${t('No news yet.', 'Još nema vesti.')}</p>`;
  }
  box.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) { open = o.dataset.open; draw(); document.getElementById('su-name').focus() } if (e.target.closest('[data-close]')) { open = null; draw() } });
  box.addEventListener('change', e => { if (e.target.id === 'su-young') { document.getElementById('su-g').hidden = !e.target.checked; document.getElementById('su-guardian').required = e.target.checked } });
  box.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), er = f.querySelector('.err'), b = f.querySelector('.btn'); b.disabled = true;
    try { done[f.dataset.event] = await OKContent.signUp({ ...d, event: f.dataset.event, under15: !!d.under15, consent: !!d.consent }); open = null; draw() }
    catch (x) { er.hidden = false; er.textContent = sr() ? ERR[x.message] || 'Nije uspelo. Probaj ponovo.' : x.message; b.disabled = false }
  });
  addEventListener('ok-lang', draw);
  OKContent.load().then(d => { data = d; draw() }, () => { failed = true; draw() });
})();
