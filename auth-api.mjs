// Murafiqi accounts: sign up, log in, reset a forgotten password with
// a recovery code, and keep each patient's anamnesis (medical history).
// Data lives in data/users.json on the laptop running the server.
// Passwords and recovery codes are stored only as scrypt hashes.
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, 'data');
const FILE = join(DIR, 'users.json');
const SESSION_MS = 12 * 60 * 60 * 1000;
const sessions = new Map(); // token -> { username, expires }
const failures = new Map(); // username -> { count, until }

function load() {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return { users: {} }; }
}
function save(db) {
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2));
  renameSync(FILE + '.tmp', FILE);
}
const hash = (secret, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(secret, salt, 32).toString('hex');
function verify(secret, stored) {
  const [salt, key] = stored.split(':');
  const a = Buffer.from(key, 'hex'), b = scryptSync(secret, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}
const recoveryCode = () => randomBytes(5).toString('hex').toUpperCase().replace(/(.{5})/, '$1-'); // e.g. 3F9A1-C02B7
// ---- Two-factor authentication (TOTP, RFC 6238) ------------------------------
// Works with any free authenticator app (Google / Microsoft Authenticator, Aegis, FreeOTP).
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const base32 = buf => { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)]; return out; };
const unbase32 = str => { let bits = ''; for (const c of str.replace(/=+$/, '').toUpperCase()) bits += B32.indexOf(c).toString(2).padStart(5, '0'); return Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2))); };
function totp(secret, step) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', unbase32(secret)).update(msg).digest();
  const o = h[19] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, '0');
}
// Accepts the current code and the one just before/after (clock drift), never the same step twice.
function checkTotp(user, code) {
  const now = Math.floor(Date.now() / 30000), c = String(code || '').replace(/\D/g, '');
  for (const step of [now - 1, now, now + 1]) if (totp(user.totp.secret, step) === c && step > (user.totp.lastStep || 0)) { user.totp.lastStep = step; return true; }
  return false;
}
const tickets = new Map(); // short-lived "password OK, waiting for 2FA code" tickets
function loginOrTicket(db, user) {
  if (!user.totp?.enabled) return { token: newSession(user.username), user: publicUser(user) };
  const ticket = randomBytes(18).toString('hex');
  tickets.set(ticket, { username: user.username, expires: Date.now() + 5 * 60 * 1000 });
  return { needs2fa: true, ticket };
}

const publicUser = u => ({
  twoFactor: !!u.totp?.enabled,
  username: u.username, name: u.name, role: u.role, profile: u.profile || null, demoSeen: !!u.demoSeen,
  ...(u.role === 'patient' ? {
    companion: u.companion || null, signs: u.signs || [], records: u.records || [], hasCard: !!u.card,
    accessLog: (u.accessLog || []).slice(-30)
  } : {})
});
// What a doctor sees once the patient has shared their file.
const patientView = u => ({ username: u.username, name: u.name, profile: u.profile || null, companion: u.companion || null,
  signs: u.signs || [], records: u.records || [] });
const PICTURES = ['apple', 'moon', 'star', 'camel', 'tree', 'house', 'fish', 'rose', 'sun'];
const pictureKey = list => Array.isArray(list) && list.length === 3 && list.every(x => PICTURES.includes(x)) ? list.join('-') : null;
const shareCode = () => Array.from(randomBytes(6), b => 'ACDEFHJKLMNPRTUVWXY34679'[b % 23]).join('');
const GRANT_MS = 24 * 60 * 60 * 1000, SHARE_MS = 30 * 60 * 1000;
function hasGrant(patient, doctor) { return (patient.grants?.[doctor] || 0) > Date.now(); }
function logAccess(patient, doctor, what) {
  patient.accessLog = [...(patient.accessLog || []), { at: new Date().toISOString(), doctor: doctor.name, what }].slice(-100);
}
function newSession(username) {
  const token = randomBytes(24).toString('hex');
  sessions.set(token, { username, expires: Date.now() + SESSION_MS });
  return token;
}

const USERNAME = /^[a-z0-9._-]{3,30}$/;
const clean = s => String(s ?? '').trim();
const blocked = username => (failures.get(username)?.until || 0) > Date.now();
function failed(username) {
  const f = failures.get(username) || { count: 0, until: 0 };
  f.count++;
  if (f.count >= 5) { f.until = Date.now() + 60_000; f.count = 0; } // 1 minute pause after 5 wrong tries
  failures.set(username, f);
}

async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) { size += c.length; if (size > 1_500_000) throw Object.assign(new Error('Too large'), { status: 413 }); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function current(req) {
  const token = /^Bearer (\w+)$/.exec(req.headers.authorization || '')?.[1];
  const s = token && sessions.get(token);
  if (!s || s.expires < Date.now()) { if (token) sessions.delete(token); return null; }
  const db = load(), user = db.users[s.username];
  return user ? { db, user, token } : null;
}

// Returns true if the request was an API call (and has been answered).
export async function handleApi(req, res, path) {
  if (!path.startsWith('/api/')) return false;
  try {
    const route = req.method + ' ' + path;
    if (route === 'POST /api/signup') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase(), name = clean(b.name), role = b.role === 'doctor' ? 'doctor' : 'patient';
      if (!name || name.length > 60) return reply(res, 400, { error: 'Please enter your name.' }), true;
      if (!USERNAME.test(username)) return reply(res, 400, { error: 'Username: 3 to 30 letters, numbers, dots or dashes.' }), true;
      if (String(b.password || '').length < 6) return reply(res, 400, { error: 'Password: at least 6 characters.' }), true;
      const db = load();
      if (db.users[username]) return reply(res, 409, { error: 'This username is already taken.' }), true;
      const code = recoveryCode();
      db.users[username] = { username, name, role, password: hash(String(b.password)), recovery: hash(code), created: new Date().toISOString(), profile: null };
      save(db);
      return reply(res, 201, { token: newSession(username), user: publicUser(db.users[username]), recoveryCode: code }), true;
    }
    if (route === 'POST /api/login') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' }), true;
      const user = load().users[username];
      if (!user || !verify(String(b.password || ''), user.password)) { failed(username); return reply(res, 401, { error: 'Wrong username or password.' }), true; }
      failures.delete(username);
      return reply(res, 200, loginOrTicket(null, user)), true;
    }
    if (route === 'POST /api/login-2fa') {
      const b = await body(req);
      const t = tickets.get(String(b.ticket || ''));
      if (!t || t.expires < Date.now()) return reply(res, 401, { error: 'Session expired. Log in again.' }), true;
      if (blocked(t.username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' }), true;
      const db = load(), user = db.users[t.username];
      if (!user?.totp?.enabled || !checkTotp(user, b.code)) { failed(t.username); return reply(res, 401, { error: 'Wrong code. Use the newest code in your authenticator app.' }), true; }
      tickets.delete(String(b.ticket));
      failures.delete(t.username);
      save(db);
      return reply(res, 200, { token: newSession(user.username), user: publicUser(user) }), true;
    }
    if (route === 'POST /api/login-card') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' }), true;
      const user = load().users[username], pics = pictureKey(b.pictures);
      if (!user?.card || !pics || !verify(clean(b.key), user.card) || !verify(pics, user.pictures)) {
        failed(username); return reply(res, 401, { error: 'Card or pictures not correct.' }), true;
      }
      failures.delete(username);
      return reply(res, 200, loginOrTicket(null, user)), true;
    }
    if (route === 'POST /api/reset') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' }), true;
      const db = load(), user = db.users[username];
      const code = clean(b.recoveryCode).toUpperCase().replace(/\s/g, '');
      if (!user || !verify(code, user.recovery)) { failed(username); return reply(res, 401, { error: 'Username or recovery code is not correct.' }), true; }
      if (String(b.newPassword || '').length < 6) return reply(res, 400, { error: 'Password: at least 6 characters.' }), true;
      const next = recoveryCode();
      user.password = hash(String(b.newPassword));
      user.recovery = hash(next); // each code works once
      save(db);
      failures.delete(username);
      for (const [t, s] of sessions) if (s.username === username) sessions.delete(t);
      return reply(res, 200, { ok: true, recoveryCode: next }), true;
    }
    const me = current(req);
    if (!me) return reply(res, 401, { error: 'Please log in.' }), true;
    if (route === 'GET /api/me') return reply(res, 200, { user: publicUser(me.user) }), true;
    if (route === 'PUT /api/me/profile') {
      const b = await body(req);
      if (typeof b.profile !== 'object' || Array.isArray(b.profile)) return reply(res, 400, { error: 'Invalid profile.' }), true;
      me.user.profile = b.profile;
      me.user.profileUpdated = new Date().toISOString();
      save(me.db);
      return reply(res, 200, { user: publicUser(me.user) }), true;
    }
    if (route === 'PUT /api/me/demo') {
      me.user.demoSeen = true;
      save(me.db);
      return reply(res, 200, { ok: true }), true;
    }
    const patientOnly = () => me.user.role === 'patient' || (reply(res, 403, { error: 'Patients only.' }), false);
    const doctorOnly = () => me.user.role === 'doctor' || (reply(res, 403, { error: 'Doctors only.' }), false);
    if (route === 'PUT /api/me/companion') {
      if (!patientOnly()) return true;
      const b = await body(req);
      me.user.companion = b.companion ? { name: clean(b.companion.name).slice(0, 60), relation: clean(b.companion.relation).slice(0, 30), consent: !!b.companion.consent } : null;
      save(me.db);
      return reply(res, 200, { user: publicUser(me.user) }), true;
    }
    if (route === 'PUT /api/me/signs') {
      if (!patientOnly()) return true;
      const b = await body(req);
      if (!Array.isArray(b.signs) || b.signs.length > 200) return reply(res, 400, { error: 'Invalid signs.' }), true;
      me.user.signs = b.signs.filter(t => t && typeof t.label === 'string' && Array.isArray(t.seq));
      save(me.db);
      return reply(res, 200, { user: publicUser(me.user) }), true;
    }
    if (route === 'POST /api/me/card') { // new login card + picture code
      if (!patientOnly()) return true;
      const b = await body(req), pics = pictureKey(b.pictures);
      if (!pics) return reply(res, 400, { error: 'Choose 3 pictures.' }), true;
      const key = randomBytes(12).toString('hex');
      me.user.card = hash(key);
      me.user.pictures = hash(pics);
      save(me.db);
      return reply(res, 200, { username: me.user.username, key }), true;
    }
    if (route === 'POST /api/me/share') { // patient consents: one-time code for a doctor
      if (!patientOnly()) return true;
      const code = shareCode();
      me.db.shares = Object.fromEntries(Object.entries(me.db.shares || {}).filter(([, v]) => v.expires > Date.now()));
      me.db.shares[code] = { username: me.user.username, expires: Date.now() + SHARE_MS };
      save(me.db);
      return reply(res, 200, { code, expiresInMin: SHARE_MS / 60000 }), true;
    }
    if (route === 'POST /api/patient/open') { // doctor redeems the patient's code
      if (!doctorOnly()) return true;
      const b = await body(req);
      const code = clean(b.code).toUpperCase().replace(/^(SIGNBRIDGE|MURAFIQI):SHARE:/, '').replace(/[^A-Z0-9]/g, '');
      const share = me.db.shares?.[code];
      if (!share || share.expires < Date.now()) return reply(res, 404, { error: 'This code is not valid or has expired. Ask the patient for a new one.' }), true;
      const patient = me.db.users[share.username];
      delete me.db.shares[code];
      patient.grants = { ...(patient.grants || {}), [me.user.username]: Date.now() + GRANT_MS };
      logAccess(patient, me.user, 'opened the file');
      save(me.db);
      return reply(res, 200, { patient: patientView(patient) }), true;
    }
    const recordRoute = /^(GET|POST) \/api\/patient\/([a-z0-9._-]+)(\/records)?$/.exec(route);
    if (recordRoute) {
      if (!doctorOnly()) return true;
      const patient = me.db.users[recordRoute[2]];
      if (!patient || patient.role !== 'patient' || !hasGrant(patient, me.user.username)) return reply(res, 403, { error: 'The patient has not shared their file with you.' }), true;
      if (recordRoute[1] === 'GET' && !recordRoute[3]) return reply(res, 200, { patient: patientView(patient) }), true;
      if (recordRoute[1] === 'POST' && recordRoute[3]) {
        const b = await body(req);
        if (!Array.isArray(b.entries) || !b.entries.length) return reply(res, 400, { error: 'Nothing to save.' }), true;
        const record = { id: randomBytes(6).toString('hex'), date: new Date().toISOString(), doctor: me.user.name, entries: b.entries.slice(0, 200), companion: b.companion || null };
        patient.records = [...(patient.records || []), record];
        logAccess(patient, me.user, 'added a consultation');
        save(me.db);
        return reply(res, 201, { patient: patientView(patient) }), true;
      }
    }
    if (route === 'POST /api/me/2fa/setup') {
      const secret = base32(randomBytes(20));
      me.user.totpPending = secret;
      save(me.db);
      const label = encodeURIComponent('Murafiqi:' + me.user.username);
      return reply(res, 200, { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=Murafiqi&algorithm=SHA1&digits=6&period=30` }), true;
    }
    if (route === 'POST /api/me/2fa/enable') {
      const b = await body(req);
      if (!me.user.totpPending) return reply(res, 400, { error: 'Start the setup again.' }), true;
      const candidate = { totp: { secret: me.user.totpPending } };
      if (!checkTotp(candidate, b.code)) return reply(res, 400, { error: 'Wrong code. Check the app shows "Murafiqi" and try the newest code.' }), true;
      me.user.totp = { secret: me.user.totpPending, enabled: true, lastStep: candidate.totp.lastStep, since: new Date().toISOString() };
      delete me.user.totpPending;
      save(me.db);
      return reply(res, 200, { user: publicUser(me.user) }), true;
    }
    if (route === 'POST /api/me/2fa/disable') {
      const b = await body(req);
      if (!me.user.totp?.enabled) return reply(res, 200, { user: publicUser(me.user) }), true;
      if (!checkTotp(me.user, b.code)) return reply(res, 400, { error: 'Wrong code.' }), true;
      delete me.user.totp;
      save(me.db);
      return reply(res, 200, { user: publicUser(me.user) }), true;
    }
    if (route === 'POST /api/logout') { sessions.delete(me.token); return reply(res, 200, { ok: true }), true; }
    return reply(res, 404, { error: 'Unknown API route.' }), true;
  } catch (e) {
    return reply(res, e.status || 500, { error: e.status ? e.message : 'Server error.' }), true;
  }
}
