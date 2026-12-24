// Rules shared by the website and the editor: article formatting, repeating dates and changed page texts.
window.OKRules = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Articles. Everything is escaped first, so whatever someone types can only ever become the few tags below. */
  const inline = t => t.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]\n]+)\]\((https:\/\/[^\s()]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  // Blank line: new paragraph. "## " heading, "- " list, **bold**, [words](https://address).
  function format(text, level = 2) {
    return esc(text).replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => {
      const out = []; let list = [], para = [];
      const flush = () => { if (list.length) out.push(`<ul>${list.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`); if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); list = []; para = [] };
      for (const l of b.split('\n')) {
        if (/^## /.test(l)) { flush(); out.push(`<h${level}>${inline(l.slice(3).trim())}</h${level}>`) }
        else if (/^- /.test(l)) { if (para.length) flush(); list.push(l.slice(2).trim()) }
        else { if (list.length) flush(); para.push(l) }
      }
      flush(); return out.join('');
    }).join('');
  }
  // The opening of an article as plain text, cut at a whole word. Headings and lists are skipped unless there's nothing else.
  function excerpt(text, max = 180) {
    const lines = String(text ?? '').split(/\r?\n/), first = lines.filter(l => !/^(## |- )/.test(l)).join('\n').trim();
    const t = (first || lines.join('\n')).replace(/^(## |- )/gm, '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\[([^\]\n]+)\]\(https:\/\/[^\s()]+\)/g, '$1').replace(/\s+/g, ' ').trim();
    return t.length <= max ? t : t.slice(0, max + 1).replace(/\s+\S*$/, '').slice(0, max).replace(/[.,;:!?…]+$/, '') + '…';
  }
  // A photo is either one the editor made smaller or one that came with the site.
  const image = src => /^(data:image\/jpeg;base64,[A-Za-z0-9+/=]+|images\/[\w-]+\.(jpg|png))$/.test(src || '') ? src : '';

  /* Dates, always as YYYY-MM-DD and counted in UTC, so clock changes can't move them. */
  const DAY = 86400000, num = d => Date.parse(d + 'T00:00Z'), iso = n => new Date(n).toISOString().slice(0, 10), plus = (d, n) => iso(num(d) + n * DAY);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
  // The nth time a date happens. A monthly date on the 31st falls on the last day of shorter months.
  function nth(start, repeat, n) {
    if (repeat === 'weekly') return plus(start, 7 * n); if (repeat === 'biweekly') return plus(start, 14 * n);
    const [y, m, d] = start.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
    return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
  }
  // The next times something happens, from a given day on, without the cancelled ones: [{ from, to }]
  function upcoming(e, from = today(), max = 8) {
    const span = e.ends_on ? Math.round((num(e.ends_on) - num(e.starts_on)) / DAY) : 0, skip = e.skip || [], out = [];
    if (!e.repeat) return (e.ends_on || e.starts_on) >= from ? [{ from: e.starts_on, to: e.ends_on || e.starts_on }] : [];
    for (let n = 0; n < 1500 && out.length < max; n++) {
      const a = nth(e.starts_on, e.repeat, n), b = plus(a, span); if (e.repeat_until && a > e.repeat_until) break;
      if (b >= from && !skip.includes(a)) out.push({ from: a, to: b });
    }
    return out;
  }
  // What is wrong with a date, in the editor's English, or null.
  function dateProblem(e) {
    if (e.ends_on && e.ends_on < e.starts_on) return 'The end can’t be before the start.';
    if (e.repeat && e.repeat_until && e.repeat_until < e.starts_on) return 'The last date can’t be before the first one.';
    if (e.repeat && e.ends_on && num(e.ends_on) - num(e.starts_on) >= ({ weekly: 7, biweekly: 14, monthly: 28 })[e.repeat] * DAY) return 'Each date has to end before the next one starts.';
    return null;
  }
  // draft, scheduled or live
  const status = (n, now = today()) => !n.published ? 'draft' : n.published_on > now ? 'scheduled' : 'live';

  /* Page texts. A text is known by its page and its original English, so a rewritten original simply drops the old change. */
  function hash(s) { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36) }
  const key = (view, en) => view + ':' + hash(en.replace(/\s+/g, ' ').trim());
  const plain = html => { const d = new DOMParser().parseFromString(html, 'text/html'); return d.body.textContent };
  // Every text on the website that can be changed by hand. Leaves out what the page itself keeps rewriting.
  function editable(doc) {
    return [...doc.querySelectorAll('[data-view]')].flatMap(v => [...v.querySelectorAll('[data-sr]')].filter(e => !e.children.length && !e.id && !e.closest('[aria-live],[role=status],[aria-hidden=true]')).map(e => {
      const en = (e.dataset.en === undefined ? e.textContent : plain(e.dataset.en)).trim(); if (!e.dataset.key) e.dataset.key = key(v.dataset.view, en);
      return { el: e, view: v.dataset.view, key: e.dataset.key, en, sr: plain(e.dataset.sr).trim(), tag: e.tagName };
    })).filter(x => x.en);
  }
  function applyTexts(doc, texts, isSr) {
    editable(doc).forEach(x => { const t = texts[x.key]; if (!t) return; x.el.dataset.en = esc(t.en || x.en); x.el.dataset.sr = esc(t.sr || x.sr); x.el.innerHTML = isSr ? x.el.dataset.sr : x.el.dataset.en });
  }
  return { esc, format, excerpt, image, today, plus, nth, upcoming, dateProblem, status, hash, key, editable, applyTexts };
})();
