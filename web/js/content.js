// Dates, news and sign-up, shared by the website and the members area.
window.OKContent = (() => {
  const c = window.OK_CONFIG || {}, live = !!(c.url && c.key), KEY = 'ok-demo-content';
  const sample = {
    events: [
      { id: 'd1', kind: 'tournament', title_en: 'World Universities Debating Championship, Ottawa', title_sr: 'Svetsko univerzitetsko prvenstvo u debati, Otava', info_en: 'Follow the championship on the World Debating website.', info_sr: 'Prvenstvo možete da pratite na sajtu World Debating.', place: 'Ottawa', link: 'https://www.worlddebating.org/', starts_on: '2026-12-27', ends_on: '2027-01-04', capacity: null, signup_open: false, published: true, sample: false },
      { id: 'd2', kind: 'course', title_en: 'Beginner course', title_sr: 'Početni kurs', info_en: 'Ten weekly sessions in Serbian. No experience needed.', info_sr: 'Deset nedeljnih susreta na srpskom. Iskustvo nije potrebno.', place: 'Belgrade', link: '', starts_on: '2027-02-22', ends_on: '2027-04-30', capacity: 30, signup_open: true, published: true, sample: true },
      { id: 'd3', kind: 'tournament', title_en: 'Spring tournament for beginners', title_sr: 'Prolećni turnir za početnike', info_en: 'Come with a partner or ask us to find you one.', info_sr: 'Dođi sa partnerom ili nam reci da ti ga nađemo.', place: 'Belgrade', link: '', starts_on: '2027-05-15', ends_on: '2027-05-16', capacity: 64, signup_open: true, published: true, sample: true }],
    news: [{ id: 'n1', title_en: 'Belgrade students hold two world titles', title_sr: 'Studenti iz Beograda imaju dve svetske titule', body_en: 'Strahinja Batanjski and Obrad Kostić won the ESL category in Sofia. Katarina Lazić and Novak Čelebić won the EFL category.', body_sr: 'Strahinja Batanjski i Obrad Kostić pobedili su u ESL kategoriji u Sofiji, a Katarina Lazić i Novak Čelebić u EFL kategoriji.', published_on: '2026-01-09', published: true }]
  };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || sample } catch (e) { return sample } };
  const call = async (path, body) => {
    const r = await fetch(c.url + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || 'The server didn’t answer. Try again in a minute.');
    return j;
  };
  return {
    live,
    async load() {
      if (!live) return read();
      const [events, news] = await Promise.all([call('events?select=*&published=eq.true&order=starts_on'), call('news?select=*&published=eq.true&order=published_on.desc&limit=20')]);
      return { events, news };
    },
    saveDemo(d) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch (e) {} },
    signUp: d => live ? call('rpc/sign_up', { p_event: d.event, p_name: d.name, p_email: d.email, p_under_15: d.under15, p_guardian: d.guardian || '', p_note: d.note || '', p_consent: d.consent }) : Promise.resolve('new')
  };
})();
