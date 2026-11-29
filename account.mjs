// Murafiqi: login (password, card + pictures, two-factor), guest access, sign-up,
// forgotten password, two-factor setup, and the "how it works" demo.
import { dollSvg, perform } from './avatar.mjs';
import { qrSvg, scanQr } from './qr.mjs';

const TOKEN = 'signbridge.token';
export const getToken = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
const setToken = t => { try { t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN); } catch {} };

const apiBase = location.origin === 'https://ismailff5.github.io' && location.pathname.startsWith('/signbridge/') ? 'https://signbridge-app.btmayman99.workers.dev/api/' : '/api/';

export async function api(path, { method = 'GET', data } = {}) {
  const res = await fetch(apiBase + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}) },
    body: data ? JSON.stringify(data) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || 'Network error'), { status: res.status });
  return json;
}
export async function currentUser() {
  if (!getToken()) return null;
  try { return (await api('me')).user; } catch { setToken(null); return null; }
}
export async function logout() {
  try { await api('logout', { method: 'POST' }); } catch {}
  setToken(null);
}
// Patients: first name. Doctors: "Dr" + family name (everything after the first name).
export const firstName = user => {
  const parts = user.name.trim().split(/\s+/);
  return user.role === 'doctor' ? 'Dr ' + (parts.slice(1).join(' ') || parts[0]) : parts[0];
};

// ---- Auth screens ----------------------------------------------------------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const field = (id, label, type = 'text', extra = '') =>
  `<label class="field" for="${id}"><span>${label}</span><span class="input-wrap"><input id="${id}" type="${type}" aria-label="${label}" ${extra} required>` +
  (type === 'password' ? `<button type="button" class="eye" data-eye="${id}" aria-label="Show password">👁</button>` : '') + '</span></label>';

export function showAuth(box, onDone, mode = 'login') {
  const shell = (title, sub, inner) => {
    box.innerHTML = `<div class="auth-card"><div class="auth-logo" aria-hidden="true">🤟</div><h1>${title}</h1><p class="note">${sub}</p>${inner}</div>`;
    for (const b of box.querySelectorAll('[data-eye]')) b.onclick = () => {
      const input = box.querySelector('#' + b.dataset.eye);
      input.type = input.type === 'password' ? 'text' : 'password';
    };
    for (const a of box.querySelectorAll('[data-go]')) a.onclick = e => { e.preventDefault(); showAuth(box, onDone, a.dataset.go); };
  };
  const error = msg => { const p = box.querySelector('.form-error'); p.textContent = msg; p.hidden = !msg; };
  const v = id => box.querySelector('#' + id).value;
  const busy = (form, on) => form.querySelectorAll('button,input').forEach(x => { x.disabled = on; });

  if (mode === 'login') {
    shell('Welcome to Murafiqi', 'Log in to continue.',
      `<button type="button" class="card-login" data-go="card"><span aria-hidden="true">💳</span><b>Log in with my card</b><small>No reading needed: scan your card, then tap your 3 pictures</small></button>
       <div class="or"><span>or with a username</span></div>
       <form id="authForm" novalidate>${field('user', 'Username', 'text', 'autocomplete="username" autocapitalize="none"')}${field('pass', 'Password', 'password', 'autocomplete="current-password"')}
       <p class="form-error" role="alert" hidden></p><button class="wide-btn">Log in</button></form>
       <div class="auth-links"><a href="#" data-go="forgot">Forgot password?</a><span>No account? <a href="#" data-go="signup">Create one</a></span></div>
       <button type="button" class="quiet guest-btn" id="guestBtn">👤 Continue as a guest<small>First visit, no account: nothing is saved</small></button>`);
    box.querySelector('#guestBtn').onclick = () => onDone({ guest: true, role: 'patient', name: 'Guest', username: 'guest', profile: null, signs: [], records: [] });
    const form = box.querySelector('#authForm');
    form.onsubmit = async e => {
      e.preventDefault();
      busy(form, true);
      try {
        const r = await api('login', { method: 'POST', data: { username: v('user'), password: v('pass') } });
        if (r.needs2fa) return twoFactorStep(box, r.ticket, onDone);
        setToken(r.token);
        onDone(r.user);
      } catch (err) { error(err.message); busy(form, false); }
    };
    box.querySelector('#user').focus();
  }

  if (mode === 'card') {
    shell('Log in with my card', 'Hold your Murafiqi card in front of the camera.',
      `<div id="scanBox"></div><p class="form-error" role="alert" hidden></p>
       <details class="manual"><summary>Type the card code instead (for a helper)</summary>
       ${field('cardCode', 'Code printed under the QR', 'text', 'autocapitalize="none"')}<button type="button" class="quiet small" id="cardManual">Continue</button></details>
       <div class="auth-links"><a href="#" data-go="login">← Back</a></div>`);
    const scanner = scanQr(box.querySelector('#scanBox'));
    const go = text => {
      const m = /^(?:(?:signbridge|murafiqi):card:)?([a-z0-9._-]+):([0-9a-f]{24})$/i.exec(String(text).trim());
      if (!m) return error('This is not a Murafiqi card.');
      scanner.stop();
      pictureLogin(box, onDone, m[1].toLowerCase(), m[2]);
    };
    scanner.result.then(go).catch(err => { if (err.message !== 'cancelled') error(err.message + '. You can type the card code below.'); });
    box.querySelector('#cardManual').onclick = () => go(v('cardCode'));
    for (const a of box.querySelectorAll('[data-go]')) a.addEventListener('click', () => scanner.stop());
  }

  if (mode === 'signup') {
    shell('Create an account', 'Choose who you are, then pick a username and password.',
      `<form id="authForm" novalidate>
       <div class="role-pick" role="radiogroup" aria-label="I am">
         <button type="button" class="role" data-role="patient" aria-pressed="true"><span aria-hidden="true">🧑</span>Patient</button>
         <button type="button" class="role" data-role="doctor" aria-pressed="false"><span aria-hidden="true">🩺</span>Doctor</button></div>
       ${field('name', 'Full name', 'text', 'autocomplete="name" maxlength="60"')}${field('user', 'Username', 'text', 'autocomplete="username" autocapitalize="none" maxlength="30"')}
       ${field('pass', 'Password (6+ characters)', 'password', 'autocomplete="new-password"')}${field('pass2', 'Repeat password', 'password', 'autocomplete="new-password"')}
       <label class="field" for="doctorPick" id="doctorField"><span>My doctor</span><select id="doctorPick" class="wide-select"><option value="">Assign automatically (least busy doctor)</option></select></label>
       <p class="form-error" role="alert" hidden></p><button class="wide-btn">Create account</button></form>
       <div class="auth-links"><span>Already have an account? <a href="#" data-go="login">Log in</a></span></div>`);
    const form = box.querySelector('#authForm');
    let role = 'patient';
    for (const b of box.querySelectorAll('[data-role]')) b.onclick = () => {
      role = b.dataset.role;
      box.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x === b));
      box.querySelector('#doctorField').hidden = role !== 'patient';
    };
    api('doctors').then(r => {
      const sel = box.querySelector('#doctorPick');
      if (sel) sel.insertAdjacentHTML('beforeend', r.doctors.map(d => `<option value="${esc(d.username)}">Dr ${esc(d.name)} · ${esc(d.specialty)} (${d.patients})</option>`).join(''));
    }).catch(() => {});
    form.onsubmit = async e => {
      e.preventDefault();
      if (v('pass') !== v('pass2')) return error('The two passwords are different.');
      busy(form, true);
      try {
        const r = await api('signup', { method: 'POST', data: { role, name: v('name'), username: v('user'), password: v('pass'), doctor: role === 'patient' ? v('doctorPick') : '' } });
        setToken(r.token);
        showCode(box, 'Account created ✓', r.recoveryCode, () => onDone(r.user));
      } catch (err) { error(err.message); busy(form, false); }
    };
  }

  if (mode === 'forgot') {
    shell('Forgot your password?', 'Enter your username and the recovery code you saved when you created your account.',
      `<form id="authForm" novalidate>${field('user', 'Username', 'text', 'autocapitalize="none"')}${field('code', 'Recovery code', 'text', 'autocapitalize="characters" placeholder="XXXXX-XXXXX"')}
       ${field('pass', 'New password (6+ characters)', 'password', 'autocomplete="new-password"')}${field('pass2', 'Repeat new password', 'password', 'autocomplete="new-password"')}
       <p class="form-error" role="alert" hidden></p><button class="wide-btn">Reset password</button></form>
       <p class="note">No recovery code? Ask the clinic team to create a new account for you.</p>
       <div class="auth-links"><a href="#" data-go="login">← Back to log in</a></div>`);
    const form = box.querySelector('#authForm');
    form.onsubmit = async e => {
      e.preventDefault();
      if (v('pass') !== v('pass2')) return error('The two passwords are different.');
      busy(form, true);
      try {
        const r = await api('reset', { method: 'POST', data: { username: v('user'), recoveryCode: v('code'), newPassword: v('pass') } });
        showCode(box, 'Password changed ✓', r.recoveryCode, () => showAuth(box, onDone, 'login'), 'Your old code no longer works. Here is your new one:');
      } catch (err) { error(err.message); busy(form, false); }
    };
  }
}

// ---- Two-factor step at login -------------------------------------------------
function twoFactorStep(box, ticket, onDone) {
  box.innerHTML = `<div class="auth-card"><div class="auth-logo" aria-hidden="true">🔐</div><h1>Security code</h1>
    <p class="note">Open your authenticator app and type the 6-digit code shown for Murafiqi.</p>
    <form id="tfaForm" novalidate><input id="tfaCode" class="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="6-digit code" placeholder="••••••">
    <p class="form-error" role="alert" hidden></p><button class="wide-btn">Confirm</button></form>
    <div class="auth-links"><a href="#" id="tfaBack">← Back to log in</a></div></div>`;
  const input = box.querySelector('#tfaCode'), err = box.querySelector('.form-error');
  input.focus();
  input.oninput = () => { input.value = input.value.replace(/\D/g, ''); if (input.value.length === 6) box.querySelector('#tfaForm').requestSubmit(); };
  box.querySelector('#tfaBack').onclick = e => { e.preventDefault(); showAuth(box, onDone, 'login'); };
  box.querySelector('#tfaForm').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('login-2fa', { method: 'POST', data: { ticket, code: input.value } }); setToken(r.token); onDone(r.user); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; input.value = ''; input.focus(); }
  };
}

// ---- Two-factor setup (My space / Doctor tab) ------------------------------------
export const AUTH_APPS = [
  ['Google Authenticator', 'Android · iPhone'], ['Microsoft Authenticator', 'Android · iPhone'],
  ['Aegis', 'Android · open source'], ['FreeOTP', 'Android · iPhone · open source']
];
export async function securitySetup(box, user, onDone) {
  const header = `<h2>Security: two-step login 🔐</h2><p class="note">For a private file (for example an illness you don't want anyone else to see): after your password or card, Murafiqi also asks for a 6-digit code from an app on your phone. Someone who steals your password or card still cannot open your file.</p>`;
  if (user.twoFactor) {
    box.innerHTML = header + `<p class="ok-line">✅ Two-step login is ON</p>
      <h3 class="sub">Turn it off</h3><div class="free"><input id="offCode" class="otp small-otp" inputmode="numeric" maxlength="6" aria-label="6-digit code" placeholder="••••••"><button class="quiet" id="offBtn">Turn off</button></div>
      <p class="form-error" role="alert" hidden></p><div class="actions"><button id="secDone">Done</button></div>`;
    box.querySelector('#secDone').onclick = () => onDone(user);
    box.querySelector('#offBtn').onclick = async () => {
      try { const r = await api('me/2fa/disable', { method: 'POST', data: { code: box.querySelector('#offCode').value } }); onDone(r.user); }
      catch (e) { const p = box.querySelector('.form-error'); p.textContent = e.message; p.hidden = false; }
    };
    return;
  }
  let setup;
  try { setup = await api('me/2fa/setup', { method: 'POST' }); } catch (e) { box.innerHTML = header + `<p class="form-error">${esc(e.message)}</p>`; return; }
  box.innerHTML = header + `<ol class="tfa-steps">
      <li><b>Install a free authenticator app</b><ul class="apps">${AUTH_APPS.map(([n, d]) => `<li><b>${n}</b> <small>${d}</small></li>`).join('')}</ul></li>
      <li><b>In the app, tap “+” and scan this QR code</b><div class="tfa-qr">${await qrSvg(setup.uri)}</div>
        <details class="manual"><summary>Can't scan? Type this key in the app</summary><code class="tfa-key">${esc(setup.secret.match(/.{1,4}/g).join(' '))}</code></details></li>
      <li><b>Type the 6-digit code the app shows</b><div class="free"><input id="onCode" class="otp small-otp" inputmode="numeric" maxlength="6" aria-label="6-digit code" placeholder="••••••"><button id="onBtn">Turn on</button></div></li></ol>
    <p class="form-error" role="alert" hidden></p><div class="actions"><button class="quiet" id="secBack">Back</button></div>`;
  box.querySelector('#secBack').onclick = () => onDone(user);
  box.querySelector('#onBtn').onclick = async () => {
    try { const r = await api('me/2fa/enable', { method: 'POST', data: { code: box.querySelector('#onCode').value } }); securitySetup(box, r.user, onDone); }
    catch (e) { const p = box.querySelector('.form-error'); p.textContent = e.message; p.hidden = false; }
  };
}

// ---- Picture code (no reading) ---------------------------------------------
export const PICTURES = { apple: '🍎', moon: '🌙', star: '⭐', camel: '🐪', tree: '🌳', house: '🏠', fish: '🐟', rose: '🌹', sun: '☀️' };
// Lets the user tap 3 pictures in order. Calls done([a, b, c]).
function picturePad(host, done) {
  let chosen = [];
  const draw = () => {
    host.innerHTML = `<div class="pic-slots">${[0, 1, 2].map(i => `<span>${chosen[i] ? PICTURES[chosen[i]] : ''}</span>`).join('')}</div>
      <div class="pic-pad">${Object.entries(PICTURES).map(([id, e]) => `<button type="button" data-pic="${id}" aria-label="${id}">${e}</button>`).join('')}</div>
      <div class="actions center"><button type="button" class="quiet small" id="picUndo" ${chosen.length ? '' : 'disabled'}>⌫ Undo</button></div>`;
    for (const b of host.querySelectorAll('[data-pic]')) b.onclick = () => {
      chosen.push(b.dataset.pic);
      if (chosen.length === 3) { const c = chosen; chosen = []; draw(); done(c); } else draw();
    };
    host.querySelector('#picUndo').onclick = () => { chosen.pop(); draw(); };
  };
  draw();
}
function pictureLogin(box, onDone, username, key) {
  box.innerHTML = `<div class="auth-card"><div class="auth-logo" aria-hidden="true">💳</div><h1>Your 3 pictures</h1>
    <p class="note">Tap your secret pictures in the right order.</p><div id="pad"></div><p class="form-error" role="alert" hidden></p>
    <div class="auth-links"><a href="#" id="back">← Back</a></div></div>`;
  box.querySelector('#back').onclick = e => { e.preventDefault(); showAuth(box, onDone, 'login'); };
  picturePad(box.querySelector('#pad'), async pictures => {
    try {
      const r = await api('login-card', { method: 'POST', data: { username, key, pictures } });
      if (r.needs2fa) return twoFactorStep(box, r.ticket, onDone);
      setToken(r.token);
      onDone(r.user);
    } catch (err) { const p = box.querySelector('.form-error'); p.textContent = err.message; p.hidden = false; }
  });
}
// Patient creates (or replaces) their card: choose 3 pictures twice, then print the card.
export function cardSetup(box, user, onDone) {
  let first = null;
  const step = (title, note) => {
    box.innerHTML = `<h2>${title}</h2><p class="note">${note}</p><div id="pad"></div><p class="form-error" role="alert" hidden></p>
      <div class="actions"><button class="quiet" id="cardBack">Back</button></div>`;
    box.querySelector('#cardBack').onclick = onDone;
    return box.querySelector('#pad');
  };
  const pick = () => picturePad(step('My login card 💳', 'Choose 3 secret pictures. You will tap them to log in, without reading.'), pics => {
    first = pics;
    picturePad(step('Again, to be sure', 'Tap the same 3 pictures again.'), async again => {
      if (again.join() !== first.join()) { pick(); box.querySelector('.form-error').textContent = 'The pictures were different. Try again.'; box.querySelector('.form-error').hidden = false; return; }
      try {
        const r = await api('me/card', { method: 'POST', data: { pictures: first } });
        const text = `murafiqi:card:${r.username}:${r.key}`;
        box.innerHTML = `<h2>Your card is ready ✓</h2><p class="note">Print it or keep a photo. Your 3 pictures are NOT on the card: remember them.</p>
          <div class="id-card" id="idCard"><div class="id-head"><span aria-hidden="true">🤟</span> MURAFIQI · مرافقي</div>
          <div class="id-body"><div class="id-qr">${await qrSvg(text)}</div><div><b>${esc(user.name)}</b><small>Patient card</small><code>${esc(text.slice(14))}</code></div></div></div>
          <div class="actions"><button id="cardPrint">🖨️ Print</button><button class="quiet" id="cardDone">Done</button></div>`;
        box.querySelector('#cardPrint').onclick = () => window.print();
        box.querySelector('#cardDone').onclick = onDone;
      } catch (err) { box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
    });
  });
  pick();
}

function showCode(box, title, code, next, intro = 'If you forget your password, this code lets you choose a new one. Write it down or take a photo of it.') {
  box.innerHTML = `<div class="auth-card"><div class="auth-logo" aria-hidden="true">🔑</div><h1>${esc(title)}</h1><p class="note">${esc(intro)}</p>
    <div class="code-box"><code>${esc(code)}</code><button class="quiet small" id="copyCode">Copy</button></div>
    <button class="wide-btn" id="codeNext">I saved my code — continue</button></div>`;
  box.querySelector('#copyCode').onclick = async e => { try { await navigator.clipboard.writeText(code); e.target.textContent = 'Copied ✓'; } catch { e.target.textContent = 'Copy failed'; } };
  box.querySelector('#codeNext').onclick = next;
}

// ---- Demo video ------------------------------------------------------------
// Plays videos/demo.mp4 if the team adds one; otherwise an animated tour.
const TOURS = {
  patient: [
    { icon: '📋', title: 'Your anamnèse', text: 'First, tap your answers about your health: age, blood type, illnesses, allergies.' },
    { icon: '🧍', title: 'Show where it hurts', text: 'Tap the body, then the exact spot, then how much it hurts.' },
    { icon: '🤟', title: 'Sign to the doctor', text: 'Sign in front of the camera. The doctor sees and hears the words.' },
    { doll: 'q-fever', title: 'The doctor answers', text: 'Each message from the doctor is signed for you, like the interpreter on TV.' },
    { icon: '👍', title: 'Reply with one tap', text: 'Yes, No, Understood… your answer goes straight to the doctor.' }],
  doctor: [
    { icon: '🗂️', title: 'Read the anamnèse', text: 'The patient fills their medical history before the consultation. You read it in French, Arabic or English.' },
    { icon: '📍', title: 'See where it hurts', text: 'Body map answers arrive in the Doctor tab, down to the ligament, with the pain level.' },
    { icon: '🤟', title: 'Understand signs', text: 'Signs the patient makes are recognised and read aloud for you.' },
    { doll: 'i-lie', title: 'Talk to the patient', text: 'Tap a question or type a message. The patient sees it signed by a video or the avatar.' },
    { icon: '🔊', title: 'Get the answers', text: 'Yes / No / Understood come back to your log and are read aloud.' }]
};
const SLIDE_MS = 4500;

export function demo(box, user, onDone) {
  box.innerHTML = `<div class="demo-intro"><div class="demo-thumb" aria-hidden="true"><span>▶</span></div>
    <h2>See how Murafiqi works</h2><p class="note">A short demo for ${user.role === 'doctor' ? 'doctors' : 'patients'} (about 25 seconds).</p>
    <div class="actions center"><button id="demoWatch">▶ Watch the demo</button><button class="quiet" id="demoSkip">Skip</button></div></div>`;
  box.querySelector('#demoSkip').onclick = onDone;
  box.querySelector('#demoWatch').onclick = async () => {
    let file = null;
    try { file = (await fetch('videos/demo.mp4', { method: 'HEAD' })).ok ? 'videos/demo.mp4' : null; } catch {}
    if (file) {
      box.innerHTML = `<video class="demo-video" src="${file}" controls autoplay playsinline></video><div class="actions center"><button id="demoDone">Continue</button></div>`;
      box.querySelector('#demoDone').onclick = onDone;
      return;
    }
    tour(box, TOURS[user.role] || TOURS.patient, onDone);
  };
}

function tour(box, slides, onDone) {
  let i = 0, paused = false, startedAt = 0, elapsed = 0, raf = 0, token = 0;
  box.innerHTML = `<div class="tour"><div class="tour-bars">${slides.map(() => '<i><b></b></i>').join('')}</div>
    <div class="tour-stage" id="tourStage"></div>
    <div class="tour-controls"><button class="quiet small" id="tPrev" aria-label="Previous">⏮</button><button class="quiet small" id="tPlay" aria-label="Pause">⏸</button>
    <button class="quiet small" id="tNext" aria-label="Next">⏭</button><button class="small" id="tDone">Skip demo</button></div></div>`;
  const bars = [...box.querySelectorAll('.tour-bars b')];
  const show = n => {
    i = Math.max(0, Math.min(slides.length - 1, n));
    elapsed = 0; startedAt = performance.now(); token++;
    const s = slides[i];
    box.querySelector('#tourStage').innerHTML = `<div class="tour-visual">${s.doll ? dollSvg() : `<span>${s.icon}</span>`}</div>
      <div class="tour-text"><small>Step ${i + 1} of ${slides.length}</small><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div>`;
    if (s.doll) {
      const svg = box.querySelector('.doll'), mine = token;
      (async () => { while (mine === token && svg.isConnected) await perform(svg, s.doll, { alive: () => mine === token }); })();
    }
    bars.forEach((b, k) => { b.style.width = k < i ? '100%' : '0%'; });
    box.querySelector('#tDone').textContent = i === slides.length - 1 ? 'Continue' : 'Skip demo';
  };
  const finish = () => { cancelAnimationFrame(raf); token++; onDone(); };
  const tick = now => {
    if (!box.isConnected) return;
    if (!paused) {
      const p = Math.min(1, (elapsed + now - startedAt) / SLIDE_MS);
      bars[i].style.width = p * 100 + '%';
      if (p >= 1) { if (i === slides.length - 1) { paused = true; box.querySelector('#tPlay').textContent = '↻'; } else show(i + 1); }
    }
    raf = requestAnimationFrame(tick);
  };
  box.querySelector('#tPrev').onclick = () => show(i - 1);
  box.querySelector('#tNext').onclick = () => (i === slides.length - 1 ? finish() : show(i + 1));
  box.querySelector('#tDone').onclick = finish;
  box.querySelector('#tPlay').onclick = e => {
    if (i === slides.length - 1 && paused && bars[i].style.width === '100%') { paused = false; e.target.textContent = '⏸'; return show(0); }
    if (paused) { paused = false; startedAt = performance.now(); e.target.textContent = '⏸'; }
    else { paused = true; elapsed += performance.now() - startedAt; e.target.textContent = '▶'; }
  };
  show(0);
  raf = requestAnimationFrame(tick);
}
