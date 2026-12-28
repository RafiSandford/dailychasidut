/* Sets the sheets on A4 canvases (so Hebrew with vowels prints correctly) and wraps the pages in a PDF.
   All measures are millimetres. */
async function makePDF(days, full, progress) {
  const HE = '"Frank Ruhl Libre"', EN = 'Literata', W = 210, H = 297, M = 17, S = 200 / 25.4, BOTTOM = H - 17;
  const pt = 25.4 / 72, wine = '#8a1435', soft = '#555';
  await Promise.all([[`400 20px ${HE}`, 'אָבג'], [`700 20px ${HE}`, 'אבגAb'], [`400 20px ${EN}`, 'Ab'], [`600 20px ${EN}`, 'Ab'], [`700 20px ${EN}`, 'Ab'], [`italic 400 20px ${EN}`, 'Ab']]
    .map(([f, t]) => document.fonts.load(f, t)));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
  const c = cv.getContext('2d'), jpgs = [];
  let y = 0, head = '', open = false;

  const font = (o) => { c.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${o.size * pt * S}px ${o.he ? HE : o.face || EN}, serif`; c.direction = o.he ? 'rtl' : 'ltr'; c.textAlign = o.he ? 'right' : 'left'; };
  /* t is a string, or a list of runs {t, b} that mixes bold and regular words (see weave in app.js). */
  const wrap = (t, w, o) => {
    if (Array.isArray(t)) return wrapRuns(t, w, o);
    font(o); const lines = []; let line = '';
    for (const word of String(t || '').split(/\s+/)) { const n = line ? line + ' ' + word : word; if (line && c.measureText(n).width > w * S) { lines.push(line); line = word; } else line = n; }
    if (line) lines.push(line); return lines;
  };
  const wrapRuns = (runs, w, o) => {
    font(o); const space = c.measureText(' ').width, lines = []; let line = [], n = 0;
    for (const r of runs) {
      font({...o, weight: r.b ? 700 : 400});
      r.t.split('\n').forEach((part, k) => {
        if (k && line.length) { lines.push(line); line = []; n = 0; }
        part.split(/\s+/).filter(Boolean).forEach((word, i) => {
          const wide = c.measureText(word).width, glue = !i && /^[,.;:]/.test(word) ? 0 : space;
          if (line.length && n + glue + wide > w * S) { lines.push(line); line = []; n = 0; }
          const x = line.length ? n + glue : 0; line.push({word, x, b: r.b}); n = x + wide;
        });
      });
    }
    if (line.length) lines.push(line); return lines;
  };
  const put = (t, x, yy, o) => {
    if (Array.isArray(t)) { for (const r of t) put(r.word, x + r.x / S, yy, {...o, weight: r.b ? 700 : 400}); return; }
     font(o); c.fillStyle = o.color || '#000'; c.fillText(t, x * S, yy * S); };
  const close = async () => { if (!open) return; const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); jpgs.push(new Uint8Array(await b.arrayBuffer())); open = false; };
  const page = async () => {
    await close(); open = true; progress(jpgs.length + 1); await new Promise(r => setTimeout(r));
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.textBaseline = 'alphabetic';
    put(head, M, 12, {size: 8.5, color: soft}); c.fillStyle = '#000'; c.fillRect(M * S, 14 * S, (W - 2 * M) * S, .25 * S);
    put(`Page ${jpgs.length + 1}`, W - M - 14, H - 9, {size: 8.5, color: soft});
    put('Contains words of Torah. Please treat with care.', M, H - 9, {size: 8.5, color: soft}); y = 20;
  };
  const room = async h => { if (y + h > BOTTOM) await page(); };
  const lh = o => o.size * pt * (o.lead || 1.42);
  const para = async (t, o, x = M, w = W - 2 * M, after = 2) => {
    const L = wrap(t, w, o), l = lh(o);
    if (o.keep) await room(l * L.length + o.keep);
    for (const line of L) { await room(l); y += l; put(line, o.he ? x + w : x, y - l * .28, o); }
    y += after;
  };
  const box = async (parts, fill, x = M, w = W - 2 * M) => {
    const p = 4, hgt = parts.reduce((a, [t, o]) => a + wrap(t, w - 2 * p, o).length * lh(o) + 1.5, 0) + 2 * p - 1.5;
    const fits = hgt < BOTTOM - 20; if (fits) { await room(hgt); c.fillStyle = fill; c.fillRect(x * S, y * S, w * S, hgt * S); }
    y += p; for (const [t, o] of parts) await para(t, o, x + p, w - 2 * p, 1.5); y += p + 1;
  };
  /* Hebrew and English beside each other; long paragraphs continue on the next page. */
  const pair = async (he, en, bold) => {
    const g = 8, w = (W - 2 * M - g) / 2, a = {size: 11.5, he: 1, lead: 1.4, weight: bold ? 700 : 400}, b = {size: 9, lead: 1.42};
    let A = wrap(he, w, a), B = wrap(en, w, b); await room(9);
    while (A.length || B.length) {
      const space = BOTTOM - y, na = Math.min(A.length, Math.floor(space / lh(a))), nb = Math.min(B.length, Math.floor(space / lh(b)));
      A.splice(0, na).forEach((t, i) => put(t, W - M, y + (i + .72) * lh(a), a));
      B.splice(0, nb).forEach((t, i) => put(t, M, y + (i + .72) * lh(b), b));
      if (A.length || B.length) await page(); else y += Math.max(na * lh(a), nb * lh(b)) + 2;
    }
    c.fillStyle = '#ccc'; if (y < BOTTOM) c.fillRect(M * S, y * S, (W - 2 * M) * S, .15 * S); y += 1.6;
  };

  for (const d of days) for (const x of d.sheets) {
    head = `Daily Chasidus  ·  ${d.day}  ·  ${d.long}, ${d.heb}`;
    await page();
    const s = x.s;
    y += 3; put(x.he, W - M, y + 6, {size: 20, he: 1, weight: 700, color: wine}); put(`${d.day}  ·  ${x.ref}`, M, y + 5.5, {size: 11, weight: 600, color: wine}); y += 11;
    if (s && x.k === 'sleep') {
      await para(s.t, {size: 23, weight: 700, face: HE, lead: 1.12}, M, W - 2 * M, 2.5);
      await para(s.i, {size: 12, italic: 1}, M, W - 2 * M, 5);
      for (const b of s.body) await para(b.p, {size: 12, lead: 1.5}, M + 8, W - 2 * M - 16, 2.4);
      await para(s.p, {size: 12, italic: 1, lead: 1.5, keep: 4}, M + 8, W - 2 * M - 16, 5);
      await para(s.q, {size: 14, he: 1, lead: 1.5}, M + 8, W - 2 * M - 16, 1);
      await para(`${s.e} (${s.v})`, {size: 10.5}, M + 8, W - 2 * M - 16, 4);
    } else if (s?.a) {
      await para(s.t, {size: 23, weight: 700, face: HE, lead: 1.12}, M, W - 2 * M, 2);
      await para(s.a[0], {size: 15, weight: 700, face: HE, lead: 1.2, color: wine}, M, W - 2 * M, .3);
      await para(`${s.a[3]}, ${s.a[6]}`, {size: 11, weight: 600}, M, W - 2 * M, 2.5);
      await para(s.i, {size: 11.5, italic: 1}, M, W - 2 * M, 3);
      await box([[`${s.a[1]}, ${s.a[4]}`, {size: 13, he: 1, lead: 1.4}], [s.a[2], {size: 9.5}]], '#eef2f9');
    } else if (s) {
      await para(s.t, {size: 23, weight: 700, face: HE, lead: 1.12}, M, W - 2 * M, 2.5);
      await para(s.i, {size: 11.5, italic: 1}, M, W - 2 * M, 4);
      await box([[s.q, {size: 14, he: 1, lead: 1.45}], [s.e, {size: 10}], [x.k === 'ns' ? s.v : s.s || x.src, {size: 8.5, color: soft}]], '#eef2f9');
      y += 1;
      for (const b of s.body) b.h ? await para(b.h, {size: 14, weight: 700, face: HE, lead: 1.25, keep: 14}, M, W - 2 * M, .8) : await para(b.p, {size: 10.5}, M, W - 2 * M, 2.4);
      await box([['To do today', {size: 13, weight: 700, face: HE, lead: 1.2}], [s.p, {size: 10.5}]], '#f8e9ed');
      if (s.w) { await para('Words to know', {size: 13, weight: 700, face: HE, lead: 1.25, keep: 8}, M, W - 2 * M, .8); for (const w of s.w) await para(`${w[0]}: ${w[1]}`, {size: 9.5}, M, W - 2 * M, .6); }
    }
    if (x.secs && (full || !s || s.a)) {
      await room(40); y += s?.a ? 2 : 6;
      await para(s?.a ? 'The dvar Torah, word for word' : 'The full text', {size: 17, weight: 700, face: HE, lead: 1.2}, M, W - 2 * M, .5);
      if (s?.n) await para('The text is in bold. The explanations between its lines are in regular type, and were added for these sheets.', {size: 9.5}, M, W - 2 * M, 1);
      await para(x.credit, {size: 8.5, color: soft}, M, W - 2 * M, 2);
      for (const t of x.secs) {
        if (t.no) { await room(18); y += 1.5; await para(`Section ${t.no}`, {size: 11, weight: 700, face: HE, color: wine}, M, W - 2 * M, .5); }
        for (let j = 0; j < Math.max(t.he.length, t.en.length); j++) await pair(t.he[j] || '', t.runs?.[j] || t.en[j] || '', !!t.runs);
      }
    }
    if (s) {
      const l = d.sourceList(x); y += 3;
      await para('Sources', {size: 13, weight: 700, face: HE, lead: 1.25, keep: 14}, M, W - 2 * M, .8);
      for (const r of l.items) await para([{t: r[0] + ':', b: true}, {t: r[1]}], {size: 9.5}, M, W - 2 * M, .6);
      if (l.more) await para(l.more, {size: 9}, M, W - 2 * M, .8);
      await para(l.own, {size: 9, italic: 1}, M, W - 2 * M);
    }
  }
  await close();
  if (!jpgs.length) throw Error('Nothing to print');

  const enc = new TextEncoder(), out = [], at = []; let len = 0;
  const add = v => { const u = typeof v === 'string' ? enc.encode(v) : v; out.push(u); len += u.length; };
  const obj = (n, v) => { at[n] = len; add(`${n} 0 obj\n`); for (const p of v) add(p); add('\nendobj\n'); };
  const n = jpgs.length; add('%PDF-1.4\n');
  obj(1, ['<</Type/Catalog/Pages 2 0 R>>']);
  obj(2, [`<</Type/Pages/Count ${n}/Kids[${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`]);
  jpgs.forEach((j, i) => {
    const k = 3 + i * 3, body = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(k, [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R>>`]);
    obj(k + 1, [`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, '\nendstream']);
    obj(k + 2, [`<</Length ${body.length}>>\nstream\n${body}\nendstream`]);
  });
  const x0 = len, total = at.length;
  add(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${x0}\n%%EOF`);
  return {blob: new Blob(out, {type: 'application/pdf'}), pages: n};
}
