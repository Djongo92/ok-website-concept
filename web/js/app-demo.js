// The pretend tournament behind the companion app. No screens here, only the rules.
// Every function takes the state, changes it and returns it, so all roles share one tournament.
const Demo = (() => {
  const CLUBS = ['Dunav', 'Avala', 'Ada', 'Kalemegdan', 'Košutnjak', 'Tašmajdan', 'Vračar', 'Zemun'];
  const FIRST = ['Mina', 'Luka', 'Sara', 'Vuk', 'Iva', 'Filip', 'Una', 'Relja', 'Tara', 'Andrej', 'Lena', 'Pavle', 'Nina', 'Uroš', 'Dunja', 'Matija'];
  const TEAMS = Array.from({ length: 32 }, (_, i) => ({
    name: CLUBS[i % 8] + ' ' + 'ABCD'[i >> 3], club: CLUBS[i % 8],
    speakers: [i * 2, i * 2 + 1].map(n => FIRST[n % 16] + ' ' + 'KPSJ'[n >> 4] + '.')
  }));
  const ROOMS = ['101', '102', '103', '201', '202', '203', '204', '205'];
  const POS = [['Opening gov.', 'Prva vlada'], ['Opening opp.', 'Prva opozicija'], ['Closing gov.', 'Druga vlada'], ['Closing opp.', 'Druga opozicija']];
  // Aleksa always judges Dunav A, so whoever tries the demo sees both sides of the same debate.
  const ME = { team: 0, judge: 'Aleksa' }, LATE = 'Goran';
  const JUDGES = ['Aleksa', 'Goran', 'Hana', 'Igor', 'Katja', 'Lazar', 'Bojana', 'Dušan'];
  const OWN_CLUB = { Hana: 'Zemun', Igor: 'Ada' };
  const MOTIONS = [
    ['This House would cap ticket prices at resale', 'Ovaj dom bi ograničio cenu karata u preprodaji'],
    ['This House believes sport has too much money', 'Ovaj dom veruje da u sportu ima previše novca'],
    ['This House would ban homework', 'Ovaj dom bi zabranio domaće zadatke'],
    ['This House regrets short-form video', 'Ovaj dom žali zbog kratkih video-formata'],
    ['This House would teach debate as a compulsory subject', 'Ovaj dom bi uveo debatu kao obavezan predmet']];
  const LAST = 5, BREAK = 8;

  const rnd = s => { s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296 };
  const total = x => x[0] + x[1];
  const bias = i => i === ME.team ? 2 : ((i * 37) % 11) / 2 - 2.5; // strength; the team you follow is a good one
  const log = (s, via, en, sr) => { s.log.unshift({ via, t: [en, sr] }); s.log.length = Math.min(s.log.length, 30); return s };
  const say = (s, to, en, sr = en) => { s.msgs.unshift({ id: ++s.ids, to, t: [en, sr] }); return s };
  const rounds = s => [...s.past, s.rooms];

  function makeBallot(s, teams) {
    const scores = teams.map(t => [0, 1].map(() => Math.round(74 + bias(t) + (rnd(s) + rnd(s) - 1) * 4)));
    const order = [0, 1, 2, 3].sort((a, b) => total(scores[b]) - total(scores[a]));
    order.forEach((p, i) => { if (i) while (total(scores[p]) >= total(scores[order[i - 1]])) scores[p][scores[p][0] > scores[p][1] ? 0 : 1]-- });
    return { rank: [0, 1, 2, 3].map(p => order.indexOf(p) + 1), scores };
  }
  // Null when the ballot can be sent, otherwise what is wrong with it.
  function problem(b, teams) {
    if (b.scores.flat().some(x => !(x >= 50 && x <= 100))) return ['Scores go from 50 to 100', 'Poeni idu od 50 do 100'];
    if (new Set(b.rank).size !== 4) return ['Two teams share a place', 'Dva tima dele mesto'];
    const o = [0, 1, 2, 3].sort((a, c) => b.rank[a] - b.rank[c]);
    for (let i = 1; i < 4; i++) if (total(b.scores[o[i]]) >= total(b.scores[o[i - 1]])) {
      const low = TEAMS[teams[o[i]]].name, high = TEAMS[teams[o[i - 1]]].name;
      return [`${low} needs a lower total than ${high}`, `${low} mora da ima manji zbir od ${high}`];
    }
    return null;
  }
  // Points and speaker totals from confirmed ballots only.
  function standings(s) {
    const r = TEAMS.map((t, i) => ({ i, name: t.name, pts: 0, spk: 0, pos: [0, 0, 0, 0], done: 0 }));
    rounds(s).forEach(rs => rs.forEach(x => x.teams.forEach((t, p) => { r[t].pos[p]++; if (x.st === 'ok') { r[t].pts += 4 - x.ballot.rank[p]; r[t].spk += total(x.ballot.scores[p]); r[t].done++ } })));
    return r.sort((a, b) => b.pts - a.pts || b.spk - a.spk || a.i - b.i);
  }
  const speakers = s => TEAMS.flatMap((t, i) => t.speakers.map((name, k) => {
    const v = rounds(s).flat().filter(x => x.st === 'ok' && x.teams.includes(i)).map(x => x.ballot.scores[x.teams.indexOf(i)][k]);
    return { name, team: t.name, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 };
  })).sort((a, b) => b.avg - a.avg);
  const PERMS = [0, 1, 2, 3].flatMap(a => [0, 1, 2, 3].flatMap(b => [0, 1, 2, 3].flatMap(c => [0, 1, 2, 3].map(d => [a, b, c, d])))).filter(p => new Set(p).size === 4);
  // Teams on similar points meet, each in the position it has had least. Real tabs also avoid repeats and break ties at random.
  function draw(s) {
    const st = standings(s), out = [];
    for (let i = 0; i < 32; i += 4) {
      const g = st.slice(i, i + 4), cost = p => p.reduce((n, x, pos) => n + g[x].pos[pos] ** 2, 0);
      const best = PERMS.reduce((a, p) => cost(p) < cost(a) ? p : a);
      out.push({ room: ROOMS[i / 4], teams: best.map(x => g[x].i), judge: '', ballot: null, st: 'waiting' });
    }
    const mine = out.find(x => x.teams.includes(ME.team)); mine.judge = ME.judge;
    // Hana lands in a room with her own club when there is one, so the CA team has something to fix.
    const clash = out.find(x => !x.judge && x.teams.some(t => TEAMS[t].club === OWN_CLUB.Hana)); if (clash) clash.judge = 'Hana';
    const rest = JUDGES.filter(j => !out.some(x => x.judge === j)); out.forEach(x => { if (!x.judge) x.judge = rest.shift() });
    return out;
  }
  const conflict = x => x.teams.some(t => TEAMS[t].club === OWN_CLUB[x.judge]);
  const mine = s => s.rooms.find(x => x.teams.includes(ME.team));
  const roomOf = (s, room) => s.rooms.find(x => x.room === room);

  function fresh() {
    const s = { v: 1, seed: 20261224, ids: 0, round: 1, phase: 'debate', rooms: [], past: [], motions: MOTIONS.map((t, i) => ({ t, out: i < 3 })), ratings: [], log: [], msgs: [], seen: {}, here: {}, prepEnd: 0, delay: 0, draft: null, paid: {}, tasks: [], decided: 0 };
    for (let r = 1; r <= 2; r++) {
      s.round = r; s.rooms = draw(s); fixPanels(s);
      s.rooms.forEach(x => { x.ballot = makeBallot(s, x.teams); x.st = 'ok'; s.ratings.push({ round: r, judge: x.judge, score: x.judge === LATE ? 2 : 3 + Math.floor(rnd(s) * 3) }) });
      s.past.push(s.rooms);
    }
    s.round = 3; s.rooms = draw(s); fixPanels(s); s.phase = 'prep'; s.log = []; s.msgs = [];
    JUDGES.forEach(j => { s.here[j] = true }); CLUBS.forEach((c, i) => { s.here[c] = true; s.paid[c] = i % 4 !== 3 });
    s.tasks = [
      ['Print ballots as a backup', 'Odštampati balote za rezervu', 'Marko', true], ['Put up room signs and arrows', 'Postaviti oznake sala i strelice', 'Sofija', true],
      ['Confirm the lunch boxes', 'Potvrditi pakovane obroke', 'Jana', false], ['Brief the volunteers', 'Održati brifing za volontere', 'Jana', true],
      ['Bring the trophies to the main hall', 'Doneti pehare u veliku salu', 'Marko', false], ['Send the feedback form', 'Poslati formular za utiske', 'Sofija', false]
    ].map(([en, sr, who, done], i) => ({ id: 't' + i, t: [en, sr], who, done }));
    s.ids = 10; s.prepEnd = Date.now() + 15 * 60000;
    say(s, 'all', 'Round 3: the motion is out. Debates start in 15 minutes.', 'Runda 3: teza je objavljena. Debate počinju za 15 minuta.');
    return log(s, 'Tabbycat', 'Round 3 motion released', 'Objavljena teza za rundu 3');
  }
  function fixPanels(s) {
    s.rooms.filter(conflict).forEach(x => {
      const y = s.rooms.find(z => z !== x && z.judge !== ME.judge && x.judge !== ME.judge && !conflict({ ...x, judge: z.judge }) && !conflict({ ...z, judge: x.judge }));
      if (y) [x.judge, y.judge] = [y.judge, x.judge];
    });
    return s;
  }
  function swap(s, a, b) {
    if (s.phase !== 'panels' || a === b || a === ME.judge || b === ME.judge) return s;
    const x = s.rooms.find(r => r.judge === a), y = s.rooms.find(r => r.judge === b); [x.judge, y.judge] = [b, a];
    return log(s, 'Tabbycat', `CA team swapped ${a} and ${b}`, `CA tim je zamenio sudije: ${a} i ${b}`);
  }
  const step = (from, to, fn) => s => { if (s.phase !== from) return s; s.phase = to; fn && fn(s); return s };
  const approvePanels = step('panels', 'approved', s => log(s, 'Tabbycat', `Panels approved for round ${s.round}`, `Odobrene sudije za rundu ${s.round}`));
  const releaseDraw = step('approved', 'drawn', s => { say(s, 'all', `Round ${s.round}: the draw is out. Open “Now” for your room.`, `Runda ${s.round}: žreb je objavljen. Tvoja sala je u delu „Sada“.`); log(s, 'Tabbycat', `Round ${s.round} draw released`, `Objavljen žreb za rundu ${s.round}`) });
  const releaseMotion = step('drawn', 'prep', s => { s.motions[s.round - 1].out = true; s.prepEnd = Date.now() + 15 * 60000; say(s, 'all', `Round ${s.round}: the motion is out. Debates start in 15 minutes.`, `Runda ${s.round}: teza je objavljena. Debate počinju za 15 minuta.`); log(s, 'OK helper', `Round ${s.round} motion released from the CA phone`, `Teza za rundu ${s.round} objavljena sa telefona CA tima`) });
  const startDebate = step('prep', 'debate', s => log(s, 'phone', 'Debate started. The timer runs on the judge’s phone.', 'Debata je počela. Vreme se meri na telefonu sudije.'));
  // One ballot arrives from another room. Goran's room waits for a reminder.
  function arrive(s) {
    if (s.phase !== 'debate') return false;
    const x = s.rooms.find(r => r.st === 'waiting' && r.judge !== ME.judge && r.judge !== LATE) || s.rooms.find(r => r.st === 'reminded');
    if (x) { x.ballot = makeBallot(s, x.teams); x.st = 'in'; log(s, 'Tabbycat', `Ballot in from room ${x.room}`, `Stigao balot iz sale ${x.room}`); return true }
    const l = s.rooms.find(r => r.st === 'waiting' && r.judge === LATE); if (l) { l.st = 'late'; return true }
    return false;
  }
  function remind(s, room) { const x = roomOf(s, room); if (x.st === 'late') { x.st = 'reminded'; log(s, 'OK helper', `Reminder sent to Judge ${x.judge}`, `Poslat podsetnik: sudija ${x.judge}`) } return s }
  function sendBallot(s, b) {
    const x = mine(s);
    if (s.phase !== 'debate' || !['waiting', 'fix'].includes(x.st) || problem(b, x.teams)) return s;
    x.ballot = JSON.parse(JSON.stringify(b)); x.st = 'in'; s.draft = null;
    return log(s, 'Tabbycat', `Ballot in from room ${x.room}, sent with Judge ${x.judge}’s private key`, `Stigao balot iz sale ${x.room}, poslat ličnim ključem: sudija ${x.judge}`);
  }
  function confirm(s, room) {
    const x = roomOf(s, room); if (x.st !== 'in') return s; x.st = 'ok';
    log(s, 'Tabbycat', `Room ${room} confirmed. The scores count now.`, `Sala ${room} je potvrđena. Poeni se sada računaju.`);
    if (s.rooms.every(r => r.st === 'ok')) s.phase = 'over'; return s;
  }
  const confirmAll = s => { s.rooms.filter(x => x.st === 'in').forEach(x => confirm(s, x.room)); return s };
  function askFix(s, room) { const x = roomOf(s, room); if (x.st !== 'in' || x.judge !== ME.judge) return s; x.st = 'fix'; s.draft = x.ballot; x.ballot = null; say(s, 'judge', `Room ${room}: please check your ballot and send it again.`, `Sala ${room}: proveri balot i pošalji ga ponovo.`); return log(s, 'OK helper', `Room ${room} asked to correct the ballot`, `Zatražena ispravka balota, sala ${room}`) }
  function drawNext(s) {
    if (s.phase !== 'over' || s.round >= LAST) return s;
    s.past.push(s.rooms); s.round++; s.rooms = draw(s); s.phase = 'panels'; s.draft = null;
    return log(s, 'Tabbycat', `Round ${s.round} drawn from the new points`, `Runda ${s.round} izvučena prema novim poenima`);
  }
  const announceBreak = s => { if (s.phase !== 'over' || s.round !== LAST) return s; s.phase = 'break'; say(s, 'all', 'The break is out! Eight teams go to the semi-finals.', 'Objavljen je brejk! Osam timova ide u polufinale.'); return log(s, 'Tabbycat', 'Break announced', 'Objavljen brejk') };
  const releaseTab = step('break', 'released', s => { say(s, 'all', 'The full tab is out, with speaker scores.', 'Objavljen je ceo tab, sa poenima govornika.'); log(s, 'Tabbycat', 'Full tab released', 'Objavljen ceo tab') });
  const breaking = s => ['break', 'released'].includes(s.phase) ? standings(s).slice(0, BREAK) : [];
  const canRate = s => ['in', 'ok'].includes(mine(s).st) && !s.ratings.some(r => r.round === s.round && r.mine);
  function rate(s, score) { if (!canRate(s) || !(score >= 1 && score <= 5)) return s; s.ratings.push({ round: s.round, judge: mine(s).judge, score, mine: true }); return log(s, 'Tabbycat', 'Judge rated with the team’s private key', 'Sudija ocenjen ličnim ključem tima') }
  const rating = (s, j) => { const v = s.ratings.filter(r => r.judge === j).map(r => r.score); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 };
  // Average team points by position over confirmed debates on one motion.
  const balance = (s, r) => { const v = (rounds(s)[r - 1] || []).filter(x => x.st === 'ok'); return v.length ? [0, 1, 2, 3].map(p => v.reduce((n, x) => n + 4 - x.ballot.rank[p], 0) / v.length) : null };

  // Who has to do something next, and what. `run` does it for them.
  function next(s) {
    const R = s.round, m = mine(s), late = s.rooms.find(x => x.st === 'late'), n = (role, en, sr, run) => ({ role, t: [en, sr], run });
    switch (s.phase) {
      case 'panels': return n('ca', 'Check the judges and approve the panels', 'Proveri sudije i odobri panele', x => approvePanels(fixPanels(x)));
      case 'approved': return n('tab', `Release the round ${R} draw`, `Objavi žreb za rundu ${R}`, releaseDraw);
      case 'drawn': return n('ca', `Release the round ${R} motion`, `Objavi tezu za rundu ${R}`, releaseMotion);
      case 'prep': return n('judge', 'Go to the room and start the debate', 'Idi u salu i počni debatu', startDebate);
      case 'debate':
        if (m.st === 'waiting') return n('judge', 'Time the speeches and send the ballot', 'Meri vreme i pošalji balot', x => sendBallot(x, makeBallot(x, mine(x).teams)));
        if (m.st === 'fix') return n('judge', 'Correct the ballot and send it again', 'Ispravi balot i pošalji ga ponovo', x => sendBallot(x, x.draft && !problem(x.draft, mine(x).teams) ? x.draft : makeBallot(x, mine(x).teams)));
        if (late) return n('tab', `Remind Judge ${late.judge}, room ${late.room}`, `Podseti: sudija ${late.judge}, sala ${late.room}`, x => remind(x, late.room));
        if (s.rooms.some(x => ['waiting', 'reminded'].includes(x.st))) return n(null, 'Ballots are arriving from the other rooms', 'Stižu baloti iz drugih sala', null);
        return n('tab', 'Check and confirm the ballots', 'Proveri i potvrdi balote', confirmAll);
      case 'over': return R < LAST ? n('tab', `Draw round ${R + 1}`, `Izvuci rundu ${R + 1}`, drawNext) : n('tab', 'Announce the break', 'Objavi brejk', announceBreak);
      case 'break': return n('tab', 'Release the full tab', 'Objavi ceo tab', releaseTab);
      default: return n(null, 'The tournament is over', 'Turnir je završen', null);
    }
  }
  return { CLUBS, TEAMS, ROOMS, POS, JUDGES, MOTIONS, OWN_CLUB, ME, LATE, LAST, BREAK, fresh, rounds, standings, speakers, problem, makeBallot, conflict, mine, roomOf, fixPanels, swap, approvePanels, releaseDraw, releaseMotion, startDebate, arrive, remind, sendBallot, confirm, confirmAll, askFix, drawNext, announceBreak, releaseTab, breaking, canRate, rate, rating, balance, next, say, log, total };
})();
if (typeof module !== 'undefined') module.exports = Demo;
