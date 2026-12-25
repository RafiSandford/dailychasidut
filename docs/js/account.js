/* The login. Signing in and storage are done by the site owner's own Google Firebase project: passwords go straight
   from this form to Google over https, and neither this site nor its repository ever holds one. Each account can only
   open its own progress (the rules are in tools/firestore.rules). The key below names the project. It is not a secret.
   While it is empty, the login does not appear and progress stays in the browser. */
const FIREBASE = {key: '', project: ''};

function makeAccount(progress, esc, cfg = FIREBASE) {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!cfg.key || window.claude || !(local || location.hostname === 'rafisandford.github.io')) return null;
  const AUTH = (cfg.auth || 'https://identitytoolkit.googleapis.com') + '/v1/accounts:', TOKEN = (cfg.token || 'https://securetoken.googleapis.com') + '/v1/token';
  const ROOT = `projects/${cfg.project}/databases/(default)/documents`, STORE = `${cfg.store || 'https://firestore.googleapis.com'}/v1/${ROOT}`;
  const ME = 'dc-account', BASE = 'dc-base', box = document.getElementById('account'), opener = document.getElementById('login');
  let me = null, token = '', until = 0, view = 'in', note = '', state = '', busy = false, timer, running = null, again = false;

  const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); v === null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const find = () => store(localStorage, ME) || store(sessionStorage, ME);
  const fail = (code, status) => Object.assign(new Error(code), {code, status});
  async function call(url, body, opt = {}) {
    let r; try { r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), ...opt}); } catch { throw fail('OFFLINE'); }
    const o = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(String(o.error?.message).match(/^[A-Z_]{4,}/)?.[0] || o.error?.status || 'HTTP_' + r.status, r.status);
    return o;
  }
  const auth = (what, body) => call(`${AUTH}${what}?key=${cfg.key}`, body);
  const keep = o => { token = o.idToken; until = Date.now() + (Number(o.expiresIn) - 60) * 1000; };
  async function fresh() {
    if (token && Date.now() < until) return token;
    const o = await call(`${TOKEN}?key=${cfg.key}`, null, {headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'refresh_token', refresh_token: me.refresh})});
    keep({idToken: o.id_token, expiresIn: o.expires_in}); return token;
  }
  const mine = () => `/progress/${me.uid}`;
  const doc = async (method, path, body) => call(STORE + path, null, {method, headers: {Authorization: 'Bearer ' + await fresh(), 'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});

  /* Saving. BASE is what this browser and the account last agreed on, so a mark that was taken off on one device
     is taken off everywhere, and a mark that was added anywhere is kept. */
  const merge = (here, base, there) => { const out = new Set(there); for (const n of here) if (!base.has(n)) out.add(n); for (const n of base) if (!here.has(n)) out.delete(n); return out; };
  const sets = o => ({lm: progress.unpack(o?.lm || ''), tanya: progress.unpack(o?.tanya || '')});
  async function round() {
    const uid = me.uid; let there = null, stamp = '';
    try { const d = await doc('GET', mine()); there = {lm: d.fields?.lm?.stringValue, tanya: d.fields?.tanya?.stringValue}; stamp = d.updateTime; }
    catch (e) { if (e.status !== 404) throw e; }
    if (me?.uid !== uid) return;
    const kept = store(localStorage, BASE), far = sets(there);
    // Nothing saved where there was something: check that the account still exists, and never take marks away for it.
    if (!there && kept?.uid === uid) { token = ''; await fresh(); }
    const base = sets(there && kept?.uid === uid ? kept : null);
    // Marks that belong to another account of this browser are not carried into this one.
    const here = kept && kept.uid !== uid ? sets(null) : progress.get(), next = {};
    for (const k of ['lm', 'tanya']) next[k] = merge(here[k], base[k], far[k]);
    const text = {lm: progress.pack(next.lm), tanya: progress.pack(next.tanya)};
    if (!there || text.lm !== there.lm || text.tanya !== there.tanya) {
      // Only if nobody else saved since we looked. If someone did, this fails and the round is done again.
      await doc('POST', ':commit', {writes: [{update: {name: ROOT + mine(), fields: {lm: {stringValue: text.lm}, tanya: {stringValue: text.tanya}, at: {timestampValue: new Date().toISOString()}}},
        currentDocument: stamp ? {updateTime: stamp} : {exists: false}}]});
      if (me?.uid !== uid) return;
    }
    // A mark made while this was on its way stays, and goes up in the next round.
    const now = progress.get(), was = kept && kept.uid !== uid ? now : here;
    for (const k of ['lm', 'tanya']) next[k] = merge(now[k], was[k], next[k]);
    store(localStorage, BASE, {uid, ...text}); progress.set(next);
    if (progress.pack(next.lm) !== text.lm || progress.pack(next.tanya) !== text.tanya) again = true;
  }
  function sync() {
    if (!me) return Promise.resolve(false);
    if (running) { again = true; return running; }
    return running = (async () => {
      state = 'Saving…'; paint(); let ok = false;
      try {
        for (let i = 0; i < 5; i++) {
          again = false;
          try { await round(); ok = true; } catch (e) { if (!['ABORTED', 'FAILED_PRECONDITION', 'ALREADY_EXISTS'].includes(e.code)) throw e; again = true; ok = false; }
          if (!again) break;
        }
        state = ok ? 'Your progress is saved in your account.' : 'Your progress will be saved again in a moment.';
      } catch (e) {
        ok = false;
        if (['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_GRANT_TYPE'].includes(e.code)) { drop(); note = 'Please log in again. Your marks are still in this browser.'; }
        else { console.warn('progress was not saved', e); state = e.code === 'OFFLINE' ? 'You are offline. Your marks are kept here and will be saved when you are back online.' : 'Your marks are kept here, but could not be saved to your account yet.'; }
      } finally { running = null; paint(); }
      return ok;
    })();
  }
  const drop = () => { me = null; token = ''; until = 0; state = ''; store(localStorage, ME, null); store(sessionStorage, ME, null); };
  const TEXT = {
    OFFLINE: 'There is no connection. Please try again when you are online.',
    INVALID_LOGIN_CREDENTIALS: 'The email or the password is not right.', EMAIL_NOT_FOUND: 'The email or the password is not right.', INVALID_PASSWORD: 'The email or the password is not right.',
    EMAIL_EXISTS: 'There is already an account with this email. Choose “Log in” instead.', INVALID_EMAIL: 'Please check the email address.', MISSING_PASSWORD: 'Please type your password.',
    WEAK_PASSWORD: 'Please choose a password of at least 8 characters.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Please choose a longer password.', TOO_MANY_ATTEMPTS_TRY_LATER: 'There were too many tries. Please wait a few minutes.', USER_DISABLED: 'This account is closed.'};
  const say = e => { console.warn(e); return TEXT[e.code] || 'Something went wrong. Please try again.'; };

  async function enter(isNew, email, password, remember) {
    const o = await auth(isNew ? 'signUp' : 'signInWithPassword', {email, password, returnSecureToken: true});
    drop(); keep(o); me = {uid: o.localId, email: o.email || email, refresh: o.refreshToken};
    store(remember ? localStorage : sessionStorage, ME, me); note = ''; view = 'me'; await sync();
  }
  async function leave() {
    if (!await sync()) { note = me ? 'Your last marks are not saved yet, so you are still logged in. Check your connection and try again.' : note; return; }
    drop(); store(localStorage, BASE, null); progress.set({lm: new Set(), tanya: new Set()});
    view = 'in'; note = 'You are logged out. Your progress is safe in your account.';
  }
  async function close(password) {
    const o = await auth('signInWithPassword', {email: me.email, password, returnSecureToken: true}); keep(o);
    await doc('DELETE', mine()); await auth('delete', {idToken: o.idToken});
    drop(); store(localStorage, BASE, null); view = 'in'; note = 'Your account was deleted. Your marks are still in this browser.';
  }

  const field = (id, label, type, auto, extra = '') => `<label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" autocomplete="${auto}" required ${extra}>`;
  const link = (v, t) => `<button type="button" class="plain" data-view="${v}">${t}</button>`;
  function body() {
    if (me && view !== 'close') return `<h2>Your account</h2><p class="who">${esc(me.email)}</p><p data-state>${esc(state)}</p><button type="button" class="main" data-out>Log out</button><p>${link('close', 'Delete my account')}</p>`;
    if (me) return `<h2>Delete your account?</h2><p>This removes your login and the progress saved in it. The marks in this browser stay.</p><input type="email" autocomplete="username" value="${esc(me.email)}" readonly aria-label="Email">${field('password', 'Your password', 'password', 'current-password')}<button class="main">Delete my account</button><p>${link('me', 'Keep my account')}</p>`;
    const email = field('email', 'Email', 'email', 'username', 'inputmode="email" autocapitalize="none" spellcheck="false"');
    if (view === 'reset') return `<h2>New password</h2><p>Type your email. You will be sent a link to choose a new password.</p>${email}<button class="main">Send the link</button><p>${link('in', 'Back to login')}</p>`;
    const isNew = view === 'new';
    return `<h2>${isNew ? 'Create an account' : 'Log in'}</h2><p>Your progress in Likutei Moharan and Tanya is saved to your account, and you can go on from any phone, tablet or computer. The marks you already have here come with you.</p>
      ${email}${field('password', isNew ? 'Choose a password (8 characters or more)' : 'Password', 'password', isNew ? 'new-password' : 'current-password', isNew ? 'minlength="8"' : '')}
      <label class="check"><input id="remember" type="checkbox" checked> Remember me on this device</label>
      <button class="main">${isNew ? 'Create account' : 'Log in'}</button>
      <p class="ways">${isNew ? link('in', 'I already have an account') : link('new', 'Create an account') + link('reset', 'Forgot password?')}</p>
      <p class="small">Logging in is optional. Google Firebase handles your email and password. This site sees your email and your marks, and never your password.</p>`;
  }
  function paint() {
    opener.textContent = me ? 'My account' : 'Log in'; const s = box.querySelector('[data-state]'); if (s) s.textContent = state;
    progress.where(me ? state : '');
  }
  function show() {
    const old = box.querySelector('#email')?.value, off = box.querySelector('#remember')?.checked === false;
    box.innerHTML = `<form><button type="button" class="shut" data-shut aria-label="Close">×</button>${body()}<p class="msg" role="status">${esc(note)}</p></form>`;
    const e = box.querySelector('#email'); if (e && old) e.value = old; if (off && box.querySelector('#remember')) box.querySelector('#remember').checked = false; paint();
  }
  const work = async (what) => {
    if (busy) return; busy = true; note = ''; const m = box.querySelector('.msg'); m.textContent = 'One moment…'; box.querySelectorAll('.main').forEach(b => b.disabled = true);
    try { await what(); show(); } catch (e) { note = say(e); m.textContent = note; } finally { busy = false; box.querySelectorAll('.main').forEach(b => b.disabled = false); }
  };
  box.addEventListener('submit', e => {
    e.preventDefault(); const v = id => box.querySelector('#' + id)?.value, email = (v('email') || '').trim(), password = v('password');
    if (me) return work(() => close(password));
    if (view === 'reset') return work(async () => {
      try { await auth('sendOobCode', {requestType: 'PASSWORD_RESET', email}); } catch (x) { if (x.code !== 'EMAIL_NOT_FOUND') throw x; }
      view = 'in'; note = 'If there is an account with this email, a link is on its way. Look in the spam folder too.';
    });
    const stay = box.querySelector('#remember').checked; work(() => enter(view === 'new', email, password, stay));
  });
  box.addEventListener('click', e => {
    if (e.target === box || e.target.closest('[data-shut]')) return box.close();
    const b = e.target.closest('[data-view]'); if (b && !busy) { view = b.dataset.view; note = ''; show(); return; }
    if (e.target.closest('[data-out]')) work(leave);
  });
  const open = () => { view = me ? 'me' : view === 'new' ? 'new' : 'in'; show(); box.showModal(); };
  opener.onclick = open; opener.hidden = false;
  progress.onchange = () => { clearTimeout(timer); timer = setTimeout(sync, 700); };
  progress.login = open;
  addEventListener('online', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('storage', e => { if (e.key !== ME) return; const o = find(); if (o?.uid !== me?.uid) { me = o; token = ''; until = 0; state = ''; paint(); if (box.open) { view = me ? 'me' : 'in'; show(); } } });
  me = find(); paint(); sync();
  return {open};
}
