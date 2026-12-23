// The survivor who answers questions. Answers live in guide-answers.js; this file does the matching and the chat window.
(() => {
  const FILLER = new Set('omar whos a an the is are was were be been do does did has have had of to in on at for with and or his her their him them he she they it its me my i you your u ur r can could would will please pls plz tell show give know about what whats which that this there any some so just really like want need get got'.split(' '));
  const SHORT = { he: 'omar', him: 'omar', his: 'omar', she: 'omar', her: 'omar', hes: 'omar', shes: 'omar', they: 'omar', them: 'omar', their: 'omar', omars: 'omar', dos: 'does', dose: 'does', r: 'are', u: 'you', ur: 'your', wat: 'what', wht: 'what', wats: 'whats', wut: 'what', hw: 'how', abt: 'about', pls: 'please', plz: 'please', proj: 'project', projs: 'projects', exp: 'experience', edu: 'education', univ: 'university', cert: 'certificate', certs: 'certificates', lang: 'language', langs: 'languages', prog: 'programming', nn: 'neural', ph: 'phone', no: 'number', omer: 'omar', omr: 'omar', ommar: 'omar', umar: 'omar', hii: 'hi', helo: 'hello', heyy: 'hey', wen: 'when', wer: 'where', whre: 'where', wher: 'where', hu: 'who', tel: 'phone' };
  const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`]/g, '').replace(/c\+\+/g, 'cplusplus').replace(/[^a-z0-9\s]/g, ' ').replace(/([a-z])\1{2,}/g, '$1$1').trim();
  const split = s => clean(s).split(/\s+/).filter(Boolean).map(w => SHORT[w] || w);
  // Edits needed to turn one word into another; swapping two neighbours counts as one slip
  function slips(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 99;
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        const same = a[i - 1] === b[j - 1] ? 0 : 1; row[j] = Math.min(p[j] + 1, row[j - 1] + 1, p[j - 1] + same);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
      }
      p2 = p; p = row;
    }
    return p[b.length];
  }
  // How it sounds: ph as f, ck as k, no vowels after the first letter
  const sound = w => (w[0] + w.slice(1).replace(/[aeiouyhw]/g, '')).replace(/ph/g, 'f').replace(/ck|q|c/g, 'k').replace(/z/g, 's').replace(/(.)\1+/g, '$1');
  const heard = new Map();
  function alike(typed, known) {
    if (typed === known) return 1;
    const key = typed + '|' + known; if (heard.has(key)) return heard.get(key);
    const n = Math.min(typed.length, known.length), top = Math.max(typed.length, known.length); let s = 0;
    if (n >= 3) {
      const allow = top <= 3 ? 0 : top <= 5 ? 1 : top <= 8 ? 2 : 3, d = slips(typed, known, allow);
      if (d <= allow && (typed[0] === known[0] || d === 1 && top > 4 || typed[0] === known[1])) s = 1 - d * (top <= 5 ? .28 : .14);
      if (n >= 5 && (typed.startsWith(known) || known.startsWith(typed))) s = Math.max(s, .85);
      if (n >= 5 && top - n <= 3 && sound(typed) === sound(known) && sound(known).length > 2) s = Math.max(s, .74);
    }
    if (heard.size > 20000) heard.clear(); heard.set(key, s); return s;
  }
  const BOOK = window.GUIDE.map(e => ({ ...e, clue: ((e.words || '') + ' ' + (e.words2 || '')).split(' ').filter(Boolean), group: (e.phrases || []).map(split) }));
  const VOCAB = new Set(BOOK.flatMap(e => e.clue));
  // Longest words first, so "aiagents" or "whatprojects" can be pulled apart
  const unstick = w => { if (w.length < 7 || VOCAB.has(w)) return [w]; for (let i = 2; i < w.length - 2; i++) { const a = w.slice(0, i), b = w.slice(i); if ((VOCAB.has(a) || FILLER.has(a)) && VOCAB.has(b)) return [a, b]; } return [w]; };
  // A named project beats the general answers about projects and programming
  const BROAD = new Set(['projects', 'programming']), PROJECT = new Set('sentinel iot sockets agents heart doordash beam digits codec shipping'.split(' '));
  function match(text) {
    const said = split(text).flatMap(unstick); if (!said.length) return null;
    const telling = said.filter(w => !FILLER.has(w)), used = new Set(); let best = null, named = null;
    for (const e of BOOK) {
      let score = 0;
      for (const w of telling) { let m = 0; for (const c of e.clue) m = Math.max(m, alike(w, c)); if (m > .5) used.add(w), score += m * m * (e.weak ? .55 : 1); }
      for (const g of e.group) {
        let at = 0, sum = 0, hits = 0, first = -1;
        for (const word of g) { let m = 0, where = -1; for (let i = at; i < said.length; i++) { const v = alike(said[i], word); if (v > m) { m = v; where = i; } } if (m > .6) { hits++; sum += m; at = where + 1; if (first < 0) first = where; } }
        if (hits === g.length && at - first <= g.length + 1) score += sum / g.length * (.75 + .45 * g.length);
      }
      if (e.small) score *= telling.length > 3 ? .45 : .95;
      if (score > (best?.score || 0)) best = { id: e.id, score, entry: e };
      if (PROJECT.has(e.id) && score > (named?.score || .6)) named = { id: e.id, score, entry: e };
    }
    if (best && BROAD.has(best.id) && named) best = named;
    if (!telling.length && said.includes('omar') && !(best?.score >= .5)) { const e = BOOK.find(x => x.id === 'about'); return { id: e.id, score: 1, entry: e }; }
    if (best && best.score < .6 && telling.filter(w => !used.has(w)).length > 1) return null; // one shaky word in a question about something else
    return best && best.score >= .5 ? best : null;
  }
  window.guideMatch = t => match(t)?.id || null; // used by the tests
  if (!document.getElementById('guide')) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)'), $ = q => document.querySelector(q);
  const figure = $('#guide'), panel = $('#guidePanel'), log = $('#guideLog'), form = $('#guideForm'), input = $('#guideInput'), chips = $('#guideChips'), hint = $('#guideHint');
  const POSE = { idle: 0, blink: 1, talk1: 2, talk2: 3, wave1: 4, wave2: 5, think: 6, shrug: 7 };
  const men = [...document.querySelectorAll('.survivor')];
  const pose = n => men.forEach(m => m.style.setProperty('--pose', POSE[n]));
  /* Acting: a list of [pose, milliseconds], then back to idle with a blink now and then */
  let act = 0, blink = 0;
  function play(steps) {
    clearTimeout(act); clearTimeout(blink);
    if (calm.matches) { pose('idle'); return; }
    const next = i => { if (i >= steps.length) { pose('idle'); return rest(); } pose(steps[i][0]); act = setTimeout(() => next(i + 1), steps[i][1]); };
    next(0);
  }
  function rest() { clearTimeout(blink); if (!calm.matches) blink = setTimeout(() => { pose('blink'); act = setTimeout(() => { pose('idle'); rest(); }, 130); }, 2400 + Math.random() * 3600); }
  const talk = chars => { const n = Math.max(4, Math.min(16, chars / 11 | 0)); play(Array.from({ length: n }, (_, i) => [i % 4 === 3 ? 'idle' : i % 2 ? 'talk2' : 'talk1', 150 + Math.random() * 90])); };
  const wave = () => play([['wave1', 220], ['wave2', 220], ['wave1', 220], ['wave2', 220], ['wave1', 260]]);

  function bubble(text, mine) {
    const p = document.createElement('p'); p.className = mine ? 'mine' : 'his'; const who = document.createElement('span'); who.className = 'sr'; who.textContent = mine ? 'You: ' : 'Guide: '; p.append(who, text); log.append(p); log.scrollTop = log.scrollHeight; return p;
  }
  function follow(go) {
    const [label, to, item] = go, a = document.createElement('a'); a.className = 'btn'; a.href = to; a.textContent = label;
    if (/^http/.test(to)) { a.target = '_blank'; a.rel = 'noopener'; } else if (to.startsWith('assets')) a.target = '_blank';
    if (to[0] === '#') a.addEventListener('click', () => { if (item) document.getElementById(document.getElementById(item)?.getAttribute('aria-labelledby'))?.click(); if (innerWidth <= 720) shut(); });
    const row = document.createElement('div'); row.className = 'go'; row.append(a); log.append(row); log.scrollTop = log.scrollHeight;
  }
  const NEXT = { hello: ['Who is Omar?', 'Projects', 'Skills'], about: ['Projects', 'Skills', 'Research'], projects: ['Network Sentinel', 'Arduino projects', 'Door Dash'], skills: ['Projects', 'Certificates', 'Experience'], contact: ['See the CV', 'LinkedIn', 'Projects'], hire: ['Skills', 'Experience', 'Projects'] };
  const USUAL = [['Projects', 'Skills', 'Contact'], ['Research', 'GPA', 'Experience'], ['Certificates', 'Languages', 'See the CV']];
  const LOST = ["Can't help you with that one. I only know about Omar's studies, work and projects. Try one of these.", "That's not something Omar left me an answer for. Pick one of these, or email Omar directly."];
  let turn = 0, missed = 0, waiting = 0, lastSaid = {};
  function offer(list) { chips.replaceChildren(...list.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => ask(t)); return b; })); }
  function reply(text) {
    const hit = match(text), e = hit?.entry; let say = e ? e.say : LOST[missed++ % LOST.length];
    if (Array.isArray(say)) { const i = ((lastSaid[e.id] ?? -1) + 1) % say.length; lastSaid[e.id] = i; say = say[i]; }
    const said = bubble(say); if (e?.go) follow(e.go); else if (!e) follow(['Email Omar', 'mailto:radyomar01@gmail.com']);
    offer(NEXT[e?.id] || USUAL[turn++ % USUAL.length]);
    log.scrollTop = Math.min(log.scrollHeight, said.offsetTop - log.offsetTop - 12); // start of the answer stays in view
    if (!e) play([['shrug', 1300]]); else if (e.id === 'hello' || e.id === 'bye') wave(); else talk(say.length);
  }
  function ask(text) {
    text = text.trim(); if (!text || waiting) return;
    bubble(text, true); input.value = ''; chips.replaceChildren();
    const dots = document.createElement('p'); dots.className = 'his dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>'; log.append(dots); log.scrollTop = log.scrollHeight;
    if (!calm.matches) { clearTimeout(act); clearTimeout(blink); pose('think'); }
    waiting = setTimeout(() => { waiting = 0; dots.remove(); reply(text); }, calm.matches ? 60 : 480 + Math.random() * 260);
  }
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });

  // Full figure on the title screen; past it, just his face, so he never covers the text
  const place = () => document.body.classList.toggle('guide-small', scrollY > innerHeight * .45);
  addEventListener('scroll', place, { passive: true }); place();

  let met = false;
  function open() {
    hint.hidden = true; panel.hidden = false; figure.setAttribute('aria-expanded', 'true'); document.body.classList.add('guide-open');
    if (!met) { met = true; bubble("Hey. I look after this place while Omar's busy. Ask me anything about Omar's work. Typos are fine."); offer(NEXT.hello); }
    wave(); if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true }); else $('#guideShut').focus({ preventScroll: true });
  }
  function shut() { panel.hidden = true; figure.setAttribute('aria-expanded', 'false'); document.body.classList.remove('guide-open'); if (panel.contains(document.activeElement) || document.activeElement === document.body) figure.focus({ preventScroll: true }); }
  figure.addEventListener('click', () => panel.hidden ? open() : shut());
  $('#guideShut').addEventListener('click', shut);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) shut(); });
  rest();
  setTimeout(() => { if (!panel.hidden || met || scrollY > innerHeight * .45) return; hint.hidden = false; wave(); setTimeout(() => { hint.hidden = true; }, 6000); }, 3500);
})();
