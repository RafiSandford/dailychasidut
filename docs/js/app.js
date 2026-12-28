/* Daily Chasidus. Data: calendar.json (dates), texts/*.json (full texts, 25 per file),
   sheets/index.json (list of batch files), sheets/<first-day>.json (written explanations by date). */
{
const START = '2026-12-24', TANYA = 238;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const dayNo = s => Math.round((D(s) - D(START)) / 864e5);
const dayName = s => `Day ${dayNo(s) + 1}`; // the day of the program: 24 December 2026 is Day 1
const long = s => D(s).toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
const cache = {};
const load = u => cache[u] ??= fetch(u, {cache:'no-cache'}).then(r => { if (!r.ok) throw Error(u); return r.json(); }).catch(e => { delete cache[u]; throw e; });
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('dc-' + k); localStorage.setItem('dc-' + k, v); } catch { return null; } };

const HASH = {'likutei-moharan':'lm', tanya:'tanya', parsha:'parsha', 'nesivos-shalom':'ns', festival:'fest', bedtime:'sleep'};
const slug = k => Object.keys(HASH).find(h => HASH[h] === k);
let cal, last, day, tab = HASH[location.hash.slice(1)] || 'lm', turn = 0;

async function item(kind, i) {
  const f = Math.floor(i / 25);
  return (await load(`texts/${kind}-${String(f).padStart(2, '0')}.json`))[i % 25];
}
async function sheetsFor(date) {
  const list = await load('sheets/index.json');
  const file = list.filter(f => f <= date).sort().pop();
  return file ? (await load(`sheets/${file}.json`))[date] || {} : {};
}
/* A dvar Torah is copied word for word. a = [author, in Hebrew, who the author was, sefer, in Hebrew, translator, place]; x = rows of Hebrew and English. */
const dvar = s => s?.a ? {s, secs:[{he:s.x.map(v => v[0]), en:s.x.map(v => v[1])}], credit:`${s.a[0]}, ${s.a[3]}, ${s.a[6]}. Hebrew text and English translation via Sefaria. English: ${s.a[5]}.`} : {s};
/* Everything one day needs, used by both the page and the PDF. */
async function dayData(date) {
  const n = dayNo(date), c = cal[date], s = await sheetsFor(date);
  const plan = await load('texts/lm-days.json'); // per day: [torah, half (0 = whole), first section, paragraph, last section, paragraph]
  const [torah, half, s1, p1, s2, p2] = plan[n % plan.length];
  const [lm, ta] = await Promise.all([item('lm', torah), item('tanya', n % TANYA)]);
  const today = (i, j) => (i > s1 || (i === s1 && j >= p1)) && (i < s2 || (i === s2 && j <= p2));
  const secs = lm.he.map((h, i) => ({no: i + 1, at: h.map((_, j) => j + 1).filter(j => today(i + 1, j))})).filter(t => t.at.length)
    .map(t => ({...t, he: t.at.map(j => lm.he[t.no - 1][j - 1]), en: t.at.map(j => (lm.en[t.no - 1] || [])[j - 1] || '')}));
  const part = ['', ', first half', ', second half'][half];
  const out = {date, sourceList, day: dayName(date), long: long(date), heb: c[0], hebHe: c[1], sheets: [
    {k:'lm', he:'ליקוטי מוהר״ן', en:'Likutei Moharan', sub:'Torah ' + lm.ref.split(' ').pop() + (half ? ', part ' + half : ''), ref:lm.ref + part, src:lm.ref,
     s:s.lm, secs, credit:'English: Moshe Mykoff, Breslov Research Institute (CC BY-NC), via Sefaria'},
    {k:'tanya', he:'תניא', en:'Tanya', sub:ta.ref.split(', ').slice(1).join(', ').replace('Likutei Amarim, ', '') + ', part ' + ta.half,
     ref:`${ta.ref}, ${ta.half === 1 ? 'first' : 'second'} half`, src:ta.ref, s:s.tanya, secs:[{he:ta.he, en:ta.en}], credit:'English: Kehot Publication Society (CC BY-NC), via Sefaria'},
    {k:'parsha', he:'פרשת ' + c[3], en:'Parsha', sub:c[2], ref:'Parashat ' + c[2], ...dvar(s.parsha)}]};
  const ns = s.ns;
  out.sheets.push({k:'ns', he:'נתיבות שלום', en:'Nesivos Shalom', sub:c[2], ref:`Nesivos Shalom on Parashat ${c[2]}`, src:ns?.v, s:ns, secs:ns && [{he:ns.x.map(v => v[0]), en:ns.x.map(v => v[1])}],
    credit:ns && `Verses: ${ns.x.map(v => v[2]).join(', ')}. ${ns.s}. The teaching is explained here in our own words. The sefer itself is under copyright, so its text is not copied.`});
  if (c[5]) out.sheets.push({k:'fest', he:c[6], en:'Festival', sub:c[5], ref:`${c[5]}, ${c[7] > date ? 'on ' + long(c[7]).replace(/ \d{4}$/, '') : 'today'}`, ...dvar(s.fest)});
  out.sheets.push({k:'sleep', he:'לילה טוב', en:'Bedtime', sub:'Read in bed', ref:'A quiet read for tonight', s:s.sleep});
  for (const x of out.sheets) if (x.s?.n) {
    x.secs.forEach(t => { t.runs = t.en.map((p, j) => weave(p, x.s.n[x.k === 'lm' ? `${t.no}.${t.at[j]}` : `${j + 1}`] || [])); });
  }
  return out;
}
/* The source text in bold, with the short explanations between its phrases in regular type.
   notes: [[position, explanation], ...]. Used by both the page and the PDF. */
function weave(text, notes) {
  if (!notes) return null;
  const out = [], trim = t => t.trimEnd().replace(/^[^\S\n]+/, ''); let from = 0; // a new line inside the text is kept
  for (const [at, note] of notes) { if (at > from) out.push({t:trim(text.slice(from, at)), b:true}); out.push({t:note}); from = at; }
  if (text.slice(from).trim()) out.push({t:trim(text.slice(from)), b:true});
  return out;
}
const wovenHTML = runs => runs.map((r, i) => (i && !/^[,.;:]/.test(r.t) ? ' ' : '') + (r.b ? `<b>${esc(r.t)}</b>` : `<span class="note-in">${esc(r.t)}</span>`)).join('');
const COLORS = {lm:'#7c1230', tanya:'#23262e', parsha:'#17583f', ns:'#80500f', fest:'#5b2a7a', sleep:'#2c3a55'};

/* Where everything on a sheet comes from, and what has no source. Used by both the page and the PDF. */
function sourceList(x) {
  const s = x.s, out = {items: s?.r || [], more: ''};
  if (s?.c?.length) out.more = `Quoted inside today’s text: ${s.c.join('; ')}.`;
  out.own = s?.a ? `The title, the line under it, the few words about the author${s.n ? ' and the notes in regular type inside the text' : ''} are Claude’s. The dvar Torah itself is ${s.a[0].replace(/^The /, 'the ')}’s, in the translation named above.`
    : x.k === 'sleep' ? 'The small details, and the thoughts between the parts of the story, are Claude’s own.'
    : `Everything else${s?.n ? ', including the notes inside the text' : ''}, the comparisons from daily life and “To do today”, is Claude’s own explanation.`;
  return out;
}
const sourcesHTML = x => { const l = sourceList(x); return `<section class="src"><h3>Sources</h3><ul>${l.items.map(r => `<li><b>${esc(r[0])}</b>: ${esc(r[1])}</li>`).join('')}</ul>${l.more ? `<p>${esc(l.more)}</p>` : ''}<p>${esc(l.own)}</p></section>`; };
function sheetHTML(x) {
  const s = x.s, text = x.secs, track = progress.has(x.k);
  let h = track ? '<section id="progress" class="progress" aria-label="Your progress"></section>' : '';
  if (s && x.k === 'sleep') return `<article class="sleep"><p class="ref">${esc(dayName(day))} · ${esc(x.ref)}</p><h2>${esc(s.t)}</h2><p class="idea">${esc(s.i)}</p>
    ${s.body.map(b => `<p>${esc(b.p)}</p>`).join('')}
    <p class="hush">${esc(s.p)}</p>
    <blockquote><p lang="he" dir="rtl">${esc(s.q)}</p><p>${esc(s.e)}</p><cite>${esc(s.v)}</cite></blockquote>
    ${sourcesHTML(x)}</article>`;
  if (s?.a) h += `<div class="lead torah"><article><p class="ref">${esc(dayName(day))} · ${esc(x.ref)}</p><h2>${esc(s.t)}</h2><p class="by">${esc(s.a[0])}</p><p class="from">${esc(s.a[3])}, ${esc(s.a[6])}</p><p class="idea">${esc(s.i)}</p></article>
    <aside><div class="q"><p lang="he" dir="rtl">${esc(s.a[1])}<br>${esc(s.a[4])}</p><p>${esc(s.a[2])}</p></div></aside></div>`;
  else if (s) h += `<div class="lead"><article><p class="ref">${esc(dayName(day))} · ${esc(x.ref)}</p><h2>${esc(s.t)}</h2><p class="idea">${esc(s.i)}</p>
    ${text ? `<a class="jump" href="#text" data-jump>${s.n ? 'Read the text with explanations inside' : 'Go to the full text in Hebrew and English'}</a>` : ''}
    ${s.body.map(b => b.h ? `<h3>${esc(b.h)}</h3>` : `<p>${esc(b.p)}</p>`).join('')}</article>
    <aside><blockquote class="q"><p lang="he" dir="rtl">${esc(s.q)}</p><p>${esc(s.e)}</p><cite>${esc(x.k === 'ns' ? s.v : s.s || x.src)}</cite></blockquote>
    <div class="do"><h3>To do today</h3><p>${esc(s.p)}</p></div>
    ${s.w ? `<div><h3>Words to know</h3><dl>${s.w.map(w => `<dt>${esc(w[0])}</dt><dd>${esc(w[1])}</dd>`).join('')}</dl></div>` : ''}</aside></div>`;
  else h += `<article><p class="ref">${esc(dayName(day))} · ${esc(x.en)}</p><h2>${esc(x.ref)}</h2><p class="note">${text
    ? 'The explanation for this day has not been written yet. New explanations are added a week at a time. The full text is ready below.'
    : 'The teaching for this day has not been written yet. New teachings are added a week at a time.'}</p></article>`;
  if (text) h += `<section class="text${s?.n ? ' woven' : ''}" id="text"><h3>${esc(s?.a ? 'The dvar Torah, word for word' : x.ref)}</h3><p>${s?.n ? 'The text is in bold. The explanations between its lines are in regular type, and were added for this site. ' : ''}${esc(x.credit)}</p>${text.map(t =>
    (t.no ? `<p class="sec">Section ${t.no}</p>` : '') +
    Array.from({length: Math.max(t.he.length, t.en.length)}, (_, j) =>
      `<div class="row"><p lang="he" dir="rtl">${esc(t.he[j])}</p><p>${t.runs?.[j] ? wovenHTML(t.runs[j]) : esc(t.en[j])}</p></div>`).join('')).join('')}</section>`;
  if (track) h += '<div id="finish" class="finish"></div>';
  if (s) h += sourcesHTML(x);
  return h;
}

const progress = makeProgress({START, plus, dayNo, long, iso, esc, load, open: d => { go(d); scrollTo(0, 0); }});
async function draw() {
  const me = ++turn, d = cal[day];
  $('dayno').textContent = dayName(day);
  $('hdate').textContent = d[1];
  $('gdate').textContent = `${long(day)}, ${d[0]}`;
  $('pick').value = day; $('prev').disabled = day <= START; $('next').disabled = day >= last;
  let data;
  try { data = await dayData(day); }
  catch { if (me === turn) $('main').innerHTML = '<p class="note">This day could not be opened. Check your connection, then choose the day again.</p>'; return; }
  if (me !== turn) return;
  const cur = data.sheets.find(x => x.k === tab) || data.sheets[0];
  $('shelf').innerHTML = data.sheets.map(x => `<button type="button" class="book" id="book-${x.k}" data-k="${x.k}" style="--c:${COLORS[x.k]}" aria-current="${x === cur}" aria-label="${esc(x.en + ', ' + x.sub)}"><span><b lang="he">${esc(x.he)}</b><small>${esc(x.sub)}</small></span></button>`).join('');
  document.body.classList.toggle('night', cur.k === 'sleep');
  $('main').innerHTML = sheetHTML(cur);
  progress.show(cur.k, day);
}
const go = d => { day = d < START ? START : d > last ? last : d; draw(); };
$('prev').onclick = () => go(plus(day, -1));
$('next').onclick = () => go(plus(day, 1));
$('today').onclick = () => go(iso(new Date()));
$('pick').onchange = e => e.target.value && go(e.target.value);
$('shelf').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; tab = b.dataset.k; if (location.hash.slice(1) === slug(tab)) draw(); else location.hash = slug(tab); };
addEventListener('hashchange', () => { if (progress.receive()) { tab = 'lm'; draw(); return; } const k = HASH[location.hash.slice(1)]; if (k) { tab = k; draw(); } });
$('main').onclick = e => { if (e.target.closest('[data-jump]')) { e.preventDefault(); $('text').scrollIntoView(); } };

for (const id of ['range', 'which', 'full']) {
  const el = $(id), v = pref(id);
  if (v !== null && v !== undefined) { if (id === 'full') el.checked = v === 'true'; else el.value = v; if (id !== 'full' && !el.value) el.selectedIndex = 0; }
  el.onchange = () => pref(id, id === 'full' ? el.checked : el.value);
}
$('pdf').onsubmit = async e => {
  e.preventDefault();
  const say = t => $('status').textContent = t;
  $('make').disabled = true;
  try {
    const r = $('range').value, count = r === 'shabbat' ? 7 - D(day).getDay() : Number(r), days = [];
    say('Preparing the sheets…');
    for (let i = 0; i < count && plus(day, i) <= last; i++) {
      const x = await dayData(plus(day, i));
      if ($('which').value === 'one') { const open = x.sheets.find(s => s.k === tab); x.sheets = open ? [open] : []; }
      x.sheets = x.sheets.filter(s => s.s || s.secs);
      days.push(x);
    }
    const {blob, pages} = await makePDF(days, $('full').checked, n => say(`Setting page ${n}…`));
    const filename = `Daily Chasidus ${day}${count > 1 ? ` (${count} days)` : ''}.pdf`;
    if (window.claude) { // inside claude.ai, files are saved through the host
      const dl = await window.claude.use?.('downloads');
      if (!dl) { say('PDF saving is not available in this view. Open this page in claude.ai, or use your browser\'s own Print command for the open sheet.'); return; }
      await dl.save({filename, data: blob});
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    say(`Saved: ${pages} ${pages === 1 ? 'page' : 'pages'}. Open the file and choose Print.`);
  } catch (err) {
    say(err?.code === 'declined' ? 'The PDF was not saved.' : err?.code === 'host_unavailable' ? 'This app cannot save files. Open this page in a browser to save the PDF.' : 'The PDF could not be made. Please try again.');
    console.error(err);
  } finally { $('make').disabled = false; }
};
/* Returning visitors: when a newer version of the site is online, open it without anyone clearing a cache.
   build.py writes the version into index.html. */
async function freshen() {
  if (window.claude) return;
  try {
    const mine = document.querySelector('script[src*="app.js"]').getAttribute('src').split('?v=')[1];
    const live = (await (await fetch(location.pathname, {cache:'reload'})).text()).match(/app\.js\?v=(\w+)/)?.[1];
    if (live && live !== mine && sessionStorage.getItem('dc-v') !== live) { sessionStorage.setItem('dc-v', live); location.reload(); }
  } catch { /* offline: keep what is open */ }
}
progress.receive();
freshen();
document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
load('calendar.json').then(c => { cal = c; last = Object.keys(c).pop(); $('pick').min = START; $('pick').max = last; go(iso(new Date())); })
  .catch(() => $('main').innerHTML = '<p class="note">The calendar could not be opened. Reload the page to try again.</p>');
}
