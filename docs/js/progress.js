/* Progress in Likutei Moharan and Tanya. What was learned is a set of day numbers (0 = the first day of the
   schedule) for each sefer, kept in this browser, and in the reader's account when they are logged in (account.js).
   A link carries a copy to another device. */
function makeProgress({START, plus, dayNo, long, iso, esc, load, open}) {
  const KEY = 'dc-done', SITE = 'https://rafisandford.github.io/dailychasidut/docs/';
  const NAME = {lm:'Likutei Moharan', tanya:'Tanya'}, UNIT = {lm:'Torahs', tanya:'chapters'};
  const has = k => k === 'lm' || k === 'tanya';
  let done = {lm:new Set(), tanya:new Set()}, saves = true, toc, plan, cur = null, undo = null, said = '', wide = false, place = '';
  const api = {onchange: null, login: null};

  const read = () => {
    try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); done = {lm:new Set(o.lm || []), tanya:new Set(o.tanya || [])}; }
    catch { saves = false; }
  };
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify({lm:[...done.lm].sort((a, b) => a - b), tanya:[...done.tanya].sort((a, b) => a - b)})); navigator.storage?.persist?.().catch(() => {}); }
    catch { saves = false; }
    api.onchange?.();
  };
  /* [0,1,2,5] <-> "0-2.5" */
  const pack = set => { const out = []; for (const n of [...set].sort((a, b) => a - b)) { const l = out.at(-1); if (l && l[1] === n - 1) l[1] = n; else out.push([n, n]); } return out.map(([a, b]) => a === b ? a : `${a}-${b}`).join('.'); };
  const unpack = t => t.split('.').filter(x => /^\d{1,5}(-\d{1,5})?$/.test(x)).flatMap(x => { const [a, b = a] = x.split('-').map(Number); return b - a > 9999 ? [] : Array.from({length: Math.max(0, b - a + 1)}, (_, i) => a + i); });
  const link = () => `${SITE}#progress=${pack(done.lm)}_${pack(done.tanya)}`;
  /* Opening such a link adds its marks to the ones already here. Returns true if the address was one. */
  const receive = () => {
    const m = location.hash.match(/^#progress=([\d.-]*)_([\d.-]*)$/); if (!m) return false;
    const before = done.lm.size + done.tanya.size;
    unpack(m[1]).forEach(n => done.lm.add(n)); unpack(m[2]).forEach(n => done.tanya.add(n)); write();
    const more = done.lm.size + done.tanya.size - before;
    said = more ? `Your progress was added here: ${more} ${more === 1 ? 'portion' : 'portions'}.` : 'This progress was already here.';
    history.replaceState(null, '', location.pathname + location.search + '#likutei-moharan');
    return true;
  };
  read();

  /* The units of a sefer (Torahs, or chapters), each with its portions: [[part, label, [portion, ...]], ...] */
  const units = k => {
    if (k === 'tanya') return toc.tanya.map(([p, l], i) => [p, l, [2 * i, 2 * i + 1]]);
    const u = []; for (const [p, count] of toc.lm) for (let i = 1; i <= count; i++) u.push([p, i, []]);
    plan.forEach((d, i) => u[d[0]][2].push(i)); return u;
  };
  const total = k => k === 'lm' ? plan.length : 2 * toc.tanya.length;
  const state = () => {
    const {k, date} = cur, T = total(k), n = dayNo(date), base = Math.floor(n / T) * T, set = done[k], today = Math.min(dayNo(iso(new Date())), base + T - 1);
    const U = units(k), learned = i => set.has(base + i), whole = U.filter(u => u[2].every(learned)).length;
    let count = 0; for (let i = 0; i < T; i++) if (learned(i)) count++;
    const missed = []; for (let i = base; i < today; i++) if (!set.has(i)) missed.push(i);
    return {k, T, n, base, set, U, learned, whole, count, missed, on: set.has(n), round: base / T + 1};
  };
  const button = s => `<button type="button" class="mark" data-do="mark" aria-pressed="${s.on}">${s.on ? '✓ Learned' : 'Mark as learned'}</button>`;
  const top = s => {
    const pct = 100 * s.count / s.T, show = !pct ? '0' : pct < 10 ? pct.toFixed(1) : Math.floor(pct);
    return `<div class="ptop"><div><p class="pname">Your progress in ${NAME[s.k]}${s.round > 1 ? `, round ${s.round}` : ''}</p>
      <div class="bar" role="progressbar" aria-label="${NAME[s.k]}" aria-valuemin="0" aria-valuemax="${s.T}" aria-valuenow="${s.count}"><i style="width:${pct}%"></i></div>
      <p class="pnum"><b>${show}%</b> · ${s.whole} of ${s.U.length} ${UNIT[s.k]} finished · ${s.count} of ${s.T} daily portions</p></div>${button(s)}</div>
      ${s.missed.length && s.count ? `<p class="behind">${s.missed.length === 1 ? 'One earlier portion is' : `${s.missed.length} earlier portions are`} not marked yet. <button type="button" class="plain" data-go="${s.missed[0]}">Go to ${s.missed.length === 1 ? 'it' : 'the first one'}</button></p>` : ''}
      ${saves ? '' : `<p class="behind">This view cannot save your progress. Use <a href="${SITE}">the website</a> to keep it.</p>`}
      <p class="said" role="status">${esc(said)}${undo ? ' <button type="button" class="plain" data-do="undo">Undo</button>' : ''}</p>
      ${place ? `<p class="place">${esc(place)}</p>` : api.login ? '<p class="place"><button type="button" class="plain" data-do="login">Log in</button> to save your progress and have it on all your devices.</p>' : ''}
      <details${wide ? ' open' : ''}><summary>See all ${UNIT[s.k]}</summary>${wide ? all(s) : ''}</details>`;
  };
  const all = s => {
    let h = `<p class="pnum">Filled means finished, and a line underneath means half. Tap a number to open it.</p>`, part = null;
    for (const [p, l, days] of s.U) {
      if (p !== part) { h += `${part === null ? '' : '</div>'}<h4>${esc(p)}</h4><div class="chips">`; part = p; }
      const c = days.filter(s.learned).length, full = c === days.length, at = days.find(i => !s.learned(i)) ?? days[0];
      h += `<button type="button" class="chip${full ? ' full' : c ? ' half' : ''}${days.includes(s.n - s.base) ? ' here' : ''}" data-go="${s.base + at}" aria-label="${esc(p)}, ${esc(l)}, ${full ? 'finished' : c ? 'half finished' : 'not learned yet'}">${esc(l)}</button>`;
    }
    const open = Array.from({length: s.n - s.base + 1}, (_, i) => s.base + i).filter(i => !s.set.has(i)).length;
    return h + `</div><div class="pmore">${open > 1 ? `<p><button type="button" class="plain" data-do="upto">Mark everything up to ${esc(long(cur.date).replace(/^\w+, /, ''))} as learned</button></p>` : ''}
      <p>${place ? 'To give a copy to someone else,' : 'Your progress is saved in this browser only. To keep a copy, or to continue on another device,'} <button type="button" class="plain" data-do="copy">share your progress link</button>${place ? '' : ' and open it there'}.</p></div>`;
  };
  const refresh = () => {
    if (!toc) return;
    for (const b of document.querySelectorAll('.book')) if (has(b.dataset.k)) {
      const n = cur && dayNo(cur.date), on = cur && done[b.dataset.k].has(n);
      b.classList.toggle('learned', !!on); b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/, learned$/, '') + (on ? ', learned' : ''));
    }
    const a = document.getElementById('progress'), z = document.getElementById('finish'); if (!a || !has(cur.k)) return;
    const s = state(), kept = document.activeElement?.dataset?.do, spot = document.activeElement?.closest?.('#finish') ? z : a;
    a.innerHTML = top(s); if (z) z.innerHTML = `<p>${s.on ? 'You have learned this portion.' : 'Finished this portion?'}</p>${button(s)}`;
    if (kept) spot.querySelector(`[data-do="${kept}"]`)?.focus({preventScroll: true});
  };
  const act = {
    mark: s => { undo = null; said = ''; s.on ? s.set.delete(s.n) : s.set.add(s.n); write(); },
    upto: s => { undo = [s.k, new Set(s.set)]; const b = s.set.size; for (let i = s.base; i <= s.n; i++) s.set.add(i); said = `${s.set.size - b} portions were marked.`; write(); },
    undo: () => { done[undo[0]] = undo[1]; undo = null; said = 'Undone.'; write(); },
    login: () => { api.login(); },
    copy: async () => {
      undo = null; const url = link();
      if (navigator.share) { try { await navigator.share({title: 'My Daily Chasidus progress', url}); said = ''; return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); said = 'The link was copied.'; } catch { said = `Copy this link: ${url}`; }
    }};
  const main = document.getElementById('main');
  main.addEventListener('click', async e => {
    const b = e.target.closest('[data-do],[data-go]'); if (!b || !cur) return;
    if (b.dataset.go) { said = ''; undo = null; wide = false; open(plus(START, Number(b.dataset.go))); return; }
    read(); await act[b.dataset.do](state()); refresh();
  });
  main.addEventListener('toggle', e => { if (e.target.closest('#progress') && e.target.open !== wide) { wide = e.target.open; refresh(); } }, true);
  addEventListener('storage', e => { if (e.key === KEY) { read(); refresh(); } });
  return Object.assign(api, {
    receive, has, pack, unpack: t => new Set(unpack(t)),
    /* For account.js: the marks as they are now, marks that came from the account, and what to say about saving. */
    get: () => { read(); return {lm: new Set(done.lm), tanya: new Set(done.tanya)}; },
    set(o) { const f = api.onchange; api.onchange = null; done = {lm: new Set(o.lm), tanya: new Set(o.tanya)}; undo = null; write(); api.onchange = f; refresh(); },
    where(t) { if (t !== place) { place = t; refresh(); } },
    /* Called after a sheet is drawn. */
    async show(k, date) {
      if (cur && (cur.date !== date || cur.k !== k)) { said = ''; undo = null; }
      cur = {k, date}; if (!toc) [toc, plan] = await Promise.all([load('texts/toc.json'), load('texts/lm-days.json')]);
      refresh();
    }});
}
