// Murafiqi API: accounts (password, card + pictures, two-factor), patients and
// their assigned doctor, anamnèse, companions, signs, consultations, consent.
// All data is in SQLite (see db.mjs). Secrets are stored only as hashes.
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';
import * as store from './db.mjs';

const SESSION_MS = 12 * 60 * 60 * 1000, GRANT_MS = 24 * 60 * 60 * 1000, SHARE_MS = 30 * 60 * 1000;
const failures = new Map(); // username -> { count, until }   (rate limiting)
const tickets = new Map();  // short-lived "password OK, waiting for 2FA code" tickets

const hash = (secret, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(secret, salt, 32).toString('hex');
function verify(secret, stored) {
  if (!stored) return false;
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
function checkTotp(secret, lastStep, code) {
  const now = Math.floor(Date.now() / 30000), c = String(code || '').replace(/\D/g, '');
  for (const step of [now - 1, now, now + 1]) if (totp(secret, step) === c && step > (lastStep || 0)) return step;
  return 0;
}

// ---- Shapes sent to the app ------------------------------------------------------
function publicUser(u) {
  const base = { username: u.username, name: u.name, role: u.role, demoSeen: !!u.demo_seen, twoFactor: !!u.totp_enabled };
  if (u.role !== 'patient') return base;
  const doctor = store.assignedDoctor(u.id);
  return { ...base, profile: store.loadProfile(u.id), companion: store.getCompanion(u.id), signs: store.personalSigns(u.id),
    records: store.consultationsOf(u.id), accessLog: store.accessLogOf(u.id), hasCard: !!u.card_hash,
    doctor: doctor && { username: doctor.username, name: doctor.name, specialty: doctor.specialty } };
}
// What a doctor sees once allowed to open the file.
const patientView = u => ({ username: u.username, name: u.name, profile: store.loadProfile(u.id), companion: store.getCompanion(u.id),
  signs: store.personalSigns(u.id), records: store.consultationsOf(u.id), doctor: store.assignedDoctor(u.id)?.name || null });

function newSession(user) {
  const token = randomBytes(24).toString('hex');
  store.createSession(user.id, token, SESSION_MS);
  return token;
}
function loginOrTicket(user) {
  if (!user.totp_enabled) return { token: newSession(user), user: publicUser(user) };
  const ticket = randomBytes(18).toString('hex');
  tickets.set(ticket, { id: user.id, username: user.username, expires: Date.now() + 5 * 60 * 1000 });
  return { needs2fa: true, ticket };
}

const PICTURES = ['apple', 'moon', 'star', 'camel', 'tree', 'house', 'fish', 'rose', 'sun'];
const pictureKey = list => Array.isArray(list) && list.length === 3 && list.every(x => PICTURES.includes(x)) ? list.join('-') : null;
const shareCode = () => Array.from(randomBytes(6), b => 'ACDEFHJKLMNPRTUVWXY34679'[b % 23]).join('');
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
  return true;
}
const bearer = req => /^Bearer (\w+)$/.exec(req.headers.authorization || '')?.[1];

// Returns true if the request was an API call (and has been answered).
export async function handleApi(req, res, path) {
  if (!path.startsWith('/api/')) return false;
  try {
    const route = req.method + ' ' + path;

    // ---------- public routes ----------
    if (route === 'GET /api/doctors') return reply(res, 200, { doctors: store.listDoctors().map(d => ({ username: d.username, name: d.name, specialty: d.specialty, patients: d.patients })) });
    if (route === 'GET /api/signs') return reply(res, 200, { signs: store.signCatalogue(), team: store.teamSigns() });
    if (route === 'POST /api/signup') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase(), name = clean(b.name), role = b.role === 'doctor' ? 'doctor' : 'patient';
      if (!name || name.length > 60) return reply(res, 400, { error: 'Please enter your name.' });
      if (!USERNAME.test(username)) return reply(res, 400, { error: 'Username: 3 to 30 letters, numbers, dots or dashes.' });
      if (String(b.password || '').length < 6) return reply(res, 400, { error: 'Password: at least 6 characters.' });
      if (store.userByName(username)) return reply(res, 409, { error: 'This username is already taken.' });
      const code = recoveryCode();
      const id = store.createUser({ username, name, role, passwordHash: hash(String(b.password)), recoveryHash: hash(code), doctorUsername: clean(b.doctor).toLowerCase() || null });
      if (role === 'doctor') store.adoptOrphans();
      const user = store.userById(id);
      return reply(res, 201, { token: newSession(user), user: publicUser(user), recoveryCode: code });
    }
    if (route === 'POST /api/login') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' });
      const user = store.userByName(username);
      if (!user || !verify(String(b.password || ''), user.password_hash)) { failed(username); return reply(res, 401, { error: 'Wrong username or password.' }); }
      failures.delete(username);
      return reply(res, 200, loginOrTicket(user));
    }
    if (route === 'POST /api/login-2fa') {
      const b = await body(req);
      const t = tickets.get(String(b.ticket || ''));
      if (!t || t.expires < Date.now()) return reply(res, 401, { error: 'Session expired. Log in again.' });
      if (blocked(t.username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' });
      const user = store.userById(t.id);
      const step = user?.totp_enabled && checkTotp(user.totp_secret, user.totp_last_step, b.code);
      if (!step) { failed(t.username); return reply(res, 401, { error: 'Wrong code. Use the newest code in your authenticator app.' }); }
      store.updateUser(user.id, { totp_last_step: step });
      tickets.delete(String(b.ticket));
      failures.delete(t.username);
      return reply(res, 200, { token: newSession(user), user: publicUser(user) });
    }
    if (route === 'POST /api/login-card') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' });
      const user = store.userByName(username), pics = pictureKey(b.pictures);
      if (!user?.card_hash || !pics || !verify(clean(b.key), user.card_hash) || !verify(pics, user.pictures_hash)) {
        failed(username); return reply(res, 401, { error: 'Card or pictures not correct.' });
      }
      failures.delete(username);
      return reply(res, 200, loginOrTicket(user));
    }
    if (route === 'POST /api/reset') {
      const b = await body(req);
      const username = clean(b.username).toLowerCase();
      if (blocked(username)) return reply(res, 429, { error: 'Too many tries. Wait one minute.' });
      const user = store.userByName(username);
      const code = clean(b.recoveryCode).toUpperCase().replace(/\s/g, '');
      if (!user || !verify(code, user.recovery_hash)) { failed(username); return reply(res, 401, { error: 'Username or recovery code is not correct.' }); }
      if (String(b.newPassword || '').length < 6) return reply(res, 400, { error: 'Password: at least 6 characters.' });
      const next = recoveryCode();
      store.updateUser(user.id, { password_hash: hash(String(b.newPassword)), recovery_hash: hash(next) }); // each code works once
      store.endAllSessions(user.id);
      failures.delete(username);
      return reply(res, 200, { ok: true, recoveryCode: next });
    }

    // ---------- logged-in routes ----------
    const token = bearer(req), me = token && store.sessionUser(token);
    if (!me) return reply(res, 401, { error: 'Please log in.' });
    const patientOnly = () => me.role === 'patient' || (reply(res, 403, { error: 'Patients only.' }), false);
    const doctorOnly = () => me.role === 'doctor' || (reply(res, 403, { error: 'Doctors only.' }), false);
    const fresh = () => publicUser(store.userById(me.id));

    if (route === 'GET /api/me') return reply(res, 200, { user: fresh() });
    if (route === 'POST /api/logout') { store.endSession(token); return reply(res, 200, { ok: true }); }
    if (route === 'PUT /api/me/demo') { store.updateUser(me.id, { demo_seen: 1 }); return reply(res, 200, { ok: true }); }
    if (route === 'PUT /api/me/profile') {
      if (!patientOnly()) return true;
      const b = await body(req);
      if (typeof b.profile !== 'object' || !b.profile || Array.isArray(b.profile)) return reply(res, 400, { error: 'Invalid profile.' });
      try { store.saveProfile(me.id, b.profile); } catch (e) { return reply(res, 400, { error: 'Invalid anamnèse answer: ' + e.message }); }
      return reply(res, 200, { user: fresh() });
    }
    if (route === 'PUT /api/me/doctor') { // the patient chooses (or changes) their doctor
      if (!patientOnly()) return true;
      const b = await body(req);
      if (!store.assignDoctor(me.id, clean(b.doctor).toLowerCase())) return reply(res, 404, { error: 'Doctor not found.' });
      return reply(res, 200, { user: fresh() });
    }
    if (route === 'PUT /api/me/companion') {
      if (!patientOnly()) return true;
      const b = await body(req);
      store.setCompanion(me.id, b.companion ? { name: clean(b.companion.name).slice(0, 60), relation: clean(b.companion.relation).slice(0, 30), consent: !!b.companion.consent } : null);
      return reply(res, 200, { user: fresh() });
    }
    if (route === 'PUT /api/me/signs') {
      if (!patientOnly()) return true;
      const b = await body(req);
      if (!Array.isArray(b.signs) || b.signs.length > 200) return reply(res, 400, { error: 'Invalid signs.' });
      store.setPersonalSigns(me.id, b.signs.filter(t => t && typeof t.label === 'string' && Array.isArray(t.seq)));
      return reply(res, 200, { user: fresh() });
    }
    if (route === 'PUT /api/signs/team') { // team / admin samples shared with every device
      if (me.role === 'patient') return reply(res, 403, { error: 'Doctors only.' });
      const b = await body(req);
      if (!Array.isArray(b.signs) || b.signs.length > 2000) return reply(res, 400, { error: 'Invalid signs.' });
      store.setTeamSigns(me.id, b.signs.filter(t => t && typeof t.label === 'string' && Array.isArray(t.seq)));
      return reply(res, 200, { signs: store.signCatalogue() });
    }
    if (route === 'POST /api/me/card') { // new login card + picture code
      if (!patientOnly()) return true;
      const b = await body(req), pics = pictureKey(b.pictures);
      if (!pics) return reply(res, 400, { error: 'Choose 3 pictures.' });
      const key = randomBytes(12).toString('hex');
      store.updateUser(me.id, { card_hash: hash(key), pictures_hash: hash(pics) });
      return reply(res, 200, { username: me.username, key });
    }
    if (route === 'POST /api/me/share') { // patient consents: one-time code for a doctor
      if (!patientOnly()) return true;
      const code = shareCode();
      store.createShareCode(me.id, code, SHARE_MS);
      return reply(res, 200, { code, expiresInMin: SHARE_MS / 60000 });
    }
    if (route === 'GET /api/doctor/patients') { // the doctor's assigned patients
      if (!doctorOnly()) return true;
      return reply(res, 200, { patients: store.myPatients(me.id) });
    }
    if (route === 'POST /api/patient/open') { // doctor redeems the patient's code
      if (!doctorOnly()) return true;
      const b = await body(req);
      const code = clean(b.code).toUpperCase().replace(/^(SIGNBRIDGE|MURAFIQI):SHARE:/, '').replace(/[^A-Z0-9]/g, '');
      const patientId = store.redeemShareCode(code);
      if (!patientId) return reply(res, 404, { error: 'This code is not valid or has expired. Ask the patient for a new one.' });
      store.grantAccess(patientId, me.id, GRANT_MS);
      store.logAccess(patientId, me, 'opened the file');
      return reply(res, 200, { patient: patientView(store.userById(patientId)) });
    }
    const recordRoute = /^(GET|POST) \/api\/patient\/([a-z0-9._-]+)(\/records)?$/.exec(route);
    if (recordRoute) {
      if (!doctorOnly()) return true;
      const patient = store.userByName(recordRoute[2]);
      if (!patient || patient.role !== 'patient' || !store.canAccess(patient.id, me.id)) return reply(res, 403, { error: 'The patient has not shared their file with you.' });
      if (recordRoute[1] === 'GET' && !recordRoute[3]) { store.logAccess(patient.id, me, 'opened the file'); return reply(res, 200, { patient: patientView(patient) }); }
      if (recordRoute[1] === 'POST' && recordRoute[3]) {
        const b = await body(req);
        if (!Array.isArray(b.entries) || !b.entries.length) return reply(res, 400, { error: 'Nothing to save.' });
        store.addConsultation(patient.id, me, b.entries.slice(0, 200), b.companion?.name);
        store.logAccess(patient.id, me, 'added a consultation');
        return reply(res, 201, { patient: patientView(patient) });
      }
    }
    if (route === 'POST /api/me/2fa/setup') {
      const secret = base32(randomBytes(20));
      store.updateUser(me.id, { totp_pending: secret });
      const label = encodeURIComponent('Murafiqi:' + me.username);
      return reply(res, 200, { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=Murafiqi&algorithm=SHA1&digits=6&period=30` });
    }
    if (route === 'POST /api/me/2fa/enable') {
      const b = await body(req);
      if (!me.totp_pending) return reply(res, 400, { error: 'Start the setup again.' });
      const step = checkTotp(me.totp_pending, 0, b.code);
      if (!step) return reply(res, 400, { error: 'Wrong code. Check the app shows "Murafiqi" and try the newest code.' });
      store.updateUser(me.id, { totp_secret: me.totp_pending, totp_enabled: 1, totp_last_step: step, totp_pending: null });
      return reply(res, 200, { user: fresh() });
    }
    if (route === 'POST /api/me/2fa/disable') {
      const b = await body(req);
      if (!me.totp_enabled) return reply(res, 200, { user: fresh() });
      if (!checkTotp(me.totp_secret, me.totp_last_step, b.code)) return reply(res, 400, { error: 'Wrong code.' });
      store.updateUser(me.id, { totp_secret: null, totp_enabled: 0, totp_last_step: 0 });
      return reply(res, 200, { user: fresh() });
    }
    return reply(res, 404, { error: 'Unknown API route.' });
  } catch (e) {
    if (!e.status) console.error(e);
    return reply(res, e.status || 500, { error: e.status ? e.message : 'Server error.' });
  }
}
