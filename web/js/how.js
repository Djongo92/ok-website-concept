// "How it all works": the language switch and the step-by-step flows.
// To change a flow, edit FLOWS. Each step is [state, who, what] or [state, question, yes, no], in English and Serbian.
(() => {
  const STATE = { demo: ['Works in the trial', 'Radi u probi'], db: ['Needs the database', 'Čeka bazu'], later: ['Not built yet', 'Još nije napravljeno'] };
  const FLOWS = [
    { t: ['Someone signs up for a course', 'Neko se prijavi za kurs'], s: [
      ['demo', ['Core team', 'Uži tim'], ['Adds the course date under “News and dates” and opens the sign-up.', 'Dodaje termin kursa u delu „Vesti i termini“ i otvara prijavu.']],
      ['demo', ['Visitor', 'Posetilac'], ['Fills in the form on “Dates and sign-up”.', 'Popunjava prijavu na strani „Termini i prijava“.']],
      ['demo', ['Under 15?', 'Mlađi od 15?'], ['The form also asks for a parent or guardian’s email.', 'Prijava traži i imejl roditelja ili staratelja.'], ['Straight on.', 'Ide dalje.']],
      ['db', ['Is the course full?', 'Da li je kurs popunjen?'], ['They go on the waiting list.', 'Osoba ide na listu čekanja.'], ['Their place waits for the core team.', 'Mesto čeka potvrdu užeg tima.']],
      ['demo', ['Core team', 'Uži tim'], ['Accepts them into a group under “Sign-ups”. For under-15s it first records that a parent agreed.', 'Prihvata prijavu i bira grupu u delu „Prijave“. Za mlađe od 15 prvo beleži saglasnost roditelja.']],
      ['later', ['Email', 'Imejl'], ['A confirmation goes out by itself. Until then the core team writes to people.', 'Potvrda stiže sama. Do tada uži tim piše ljudima.']]] },
    { t: ['Someone needs a login', 'Nekome treba nalog'], s: [
      ['db', ['New person', 'Nova osoba'], ['Types their email and gets a sign-in link. There’s no password.', 'Upisuje imejl i dobija link za prijavu. Lozinke nema.']],
      ['db', ['New person', 'Nova osoba'], ['Asks for a role, such as debater or trainer.', 'Traži ulogu, na primer debater ili trener.']],
      ['demo', ['Does the core team know them?', 'Da li ih uži tim poznaje?'], ['Approves the role and links the login to their name on old results.', 'Odobrava ulogu i povezuje nalog sa imenom na starim rezultatima.'], ['Declines, and nothing opens.', 'Odbija i ništa se ne otvara.']],
      ['db', ['Database', 'Baza'], ['Shows only what that role may see.', 'Prikazuje samo ono što ta uloga sme da vidi.']]] },
    { t: ['Results come in from a tournament', 'Stignu rezultati sa turnira'], s: [
      ['demo', ['Tab team', 'Tab tim'], ['Drops the results file into “Load a tab”.', 'Ubacuje fajl sa rezultatima u „Učitaj tab“.']],
      ['demo', ['Any mistakes in the file?', 'Ima li grešaka u fajlu?'], ['Shows the lines to fix. Nothing is added yet.', 'Pokazuje redove za ispravku. Još ništa nije dodato.'], ['Goes on to the names.', 'Prelazi na imena.']],
      ['demo', ['Does a name look familiar?', 'Da li je neko ime poznato?'], ['Asks whether it’s the same person and remembers the answer.', 'Pita da li je to ista osoba i pamti odgovor.'], ['Adds a new person.', 'Dodaje novu osobu.']],
      ['demo', ['Debaters', 'Debateri'], ['See their own speeches, scores and rooms.', 'Vide svoje govore, poene i sale.']],
      ['later', ['Tabbycat', 'Tabbycat'], ['Sends the results over directly, without a file.', 'Šalje rezultate direktno, bez fajla.']]] },
    { t: ['OK has news or a new date', 'OK ima vest ili novi termin'], s: [
      ['demo', ['Core team', 'Uži tim'], ['Writes an article or adds a date under “News and dates”, in both languages, with a preview.', 'Piše članak ili dodaje termin u delu „Vesti i termini“, na oba jezika, uz prikaz kako će izgledati.']],
      ['demo', ['Is there a photo?', 'Ima li fotografije?'], ['They describe it and confirm that everyone in it agreed.', 'Opisuje je i potvrđuje da su se svi na njoj saglasili.'], ['Straight on.', 'Ide dalje.']],
      ['demo', ['Ready to show?', 'Spremno za objavu?'], ['It’s on the website from the chosen day. In the trial, only in your browser.', 'Na sajtu je od izabranog dana. U probi samo u tvom pregledaču.'], ['It’s saved as a draft that nobody else sees.', 'Čuva se kao nacrt koji niko drugi ne vidi.']],
      ['db', ['Visitors', 'Posetioci'], ['Everyone sees it, on every phone and computer.', 'Svi je vide, na svakom telefonu i računaru.']]] },
    { t: ['A round is played at a tournament', 'Igra se runda na turniru'], s: [
      ['demo', ['CA team', 'CA tim'], ['Checks that no judge has their own club, and approves the panels.', 'Proverava da nijedan sudija nema svoj klub i odobrava raspored.']],
      ['demo', ['Tab team', 'Tab tim'], ['Releases the draw. Everyone sees their room.', 'Objavljuje žreb. Svi vide svoju salu.']],
      ['demo', ['CA team', 'CA tim'], ['Releases the motion, and 15 minutes of prep begin.', 'Objavljuje tezu i počinje 15 minuta pripreme.']],
      ['demo', ['Judge', 'Sudija'], ['Times eight speeches, then ranks the teams and scores the speakers.', 'Meri osam govora, pa određuje plasman i poene.']],
      ['demo', ['Do the places and scores match?', 'Da li se plasman i poeni slažu?'], ['The ballot goes to the tab team and the decision guide opens.', 'Balot ide tab timu i otvara se vodič za odluku.'], ['The app says what to fix.', 'Aplikacija kaže šta treba ispraviti.']],
      ['demo', ['Tab team', 'Tab tim'], ['Confirms the ballots, reminds late judges and draws the next round.', 'Potvrđuje balote, podseća one koji kasne i izvlači sledeću rundu.']],
      ['later', ['Tabbycat', 'Tabbycat'], ['Holds the real draw and ballots. The trial only pretends to.', 'Čuva pravi žreb i balote. Proba se samo pretvara da to radi.']]] },
    { t: ['A pair prepares for a big competition', 'Tim se sprema za veliko takmičenje'], s: [
      ['demo', ['The pair', 'Tim'], ['Opens “Practice” in the app, then picks the competition and splits the topics.', 'Otvara „Vežbu“ u aplikaciji, bira takmičenje i deli teme.']],
      ['demo', ['Each debater', 'Svako za sebe'], ['Practises speeches, starting with the position they’ve used least.', 'Vežba govore, počevši od pozicije koju najređe koristi.']],
      ['demo', ['The pair', 'Tim'], ['Does practice debates and writes down what the judge said.', 'Igra debate za vežbu i zapisuje komentare sudije.']],
      ['demo', ['Has the same comment come up three times?', 'Da li se isti komentar ponovio tri puta?'], ['It goes to the top of the list, with an exercise.', 'Ide na vrh liste, uz vežbu.'], ['Practice goes on as planned.', 'Vežba ide po planu.']],
      ['db', ['Two phones', 'Dva telefona'], ['Both partners see the same plan, and can invite a coach.', 'Oba partnera vide isti plan i mogu da pozovu trenera.']],
      ['later', ['Members area', 'Članski deo'], ['Real tournament scores choose what to practise.', 'Pravi rezultati sa turnira biraju šta da se vežba.']]] },
    { t: ['Someone wants their data removed', 'Neko želi da se obrišu njegovi podaci'], s: [
      ['demo', ['Do they have a login?', 'Da li osoba ima nalog?'], ['They ask under “My data”.', 'Traži brisanje u delu „Moji podaci“.'], ['They write to OK. There’s no button for that yet.', 'Piše OK. Za to još nema dugmeta.']],
      ['demo', ['Core team', 'Uži tim'], ['Confirms the request.', 'Potvrđuje zahtev.']],
      ['db', ['Database', 'Baza'], ['Deletes the login, course records, sign-ups and alumni profile. Results stay, with “Former member” in place of the name.', 'Briše nalog, podatke sa kurseva, prijave i alumni profil. Rezultati ostaju, sa „Bivši član“ umesto imena.']]] }
  ];
  const $ = s => document.querySelector(s); let sr = false, at = 0;
  try { sr = localStorage.getItem('ok-lang') === 'sr' } catch (e) {}
  const P = x => x[sr ? 1 : 0], chip = k => `<span class="st ${k}">${P(STATE[k])}</span>`;
  function draw() {
    document.documentElement.lang = sr ? 'sr-Latn' : 'en'; document.title = sr ? 'Otvorena komunikacija: kako radi novi sajt' : 'Otvorena komunikacija: how the new website works';
    document.querySelectorAll('[data-sr]').forEach(e => { if (e.dataset.en === undefined) e.dataset.en = e.textContent; e.textContent = sr ? e.dataset.sr : e.dataset.en });
    const l = $('#lang'); l.textContent = sr ? 'EN' : 'SR'; l.setAttribute('aria-label', sr ? 'EN, switch to English' : 'SR, prebaci na srpski');
    $('#pick').setAttribute('aria-label', sr ? 'Izaberi situaciju' : 'Pick a situation');
    $('#pick').innerHTML = FLOWS.map((f, i) => `<button data-i="${i}" aria-pressed="${i === at}">${P(f.t)}</button>`).join('');
    $('#key').innerHTML = Object.keys(STATE).map(chip).join('');
    $('#list').innerHTML = FLOWS[at].s.map(([k, a, b, c]) => c ? `<li class="q"><span class="who">${P(a)}</span><dl><dt>${sr ? 'Da' : 'Yes'}</dt><dd>${P(b)}</dd><dt>${sr ? 'Ne' : 'No'}</dt><dd>${P(c)}</dd></dl>${chip(k)}</li>` : `<li><span class="who">${P(a)}</span><span>${P(b)}</span>${chip(k)}</li>`).join('');
  }
  $('#lang').onclick = () => { sr = !sr; try { localStorage.setItem('ok-lang', sr ? 'sr' : 'en') } catch (e) {} draw() };
  $('#pick').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { at = +b.dataset.i; draw(); $(`[data-i="${at}"]`).focus() } };
  if (parent !== window) parent.postMessage({ ok: 'ready', page: 'how' }, '*');
  draw();
})();
