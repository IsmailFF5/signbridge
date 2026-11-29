// Murafiqi database: SQLite through Node's built-in driver (node:sqlite),
// no external package. One file: data/murafiqi.db (never committed).
//
// Design:
//  - users            one row per account (patient, doctor, admin); secrets only as hashes
//  - doctors          doctor-specific data (1:1 with users)
//  - patients         patient-specific data + typed anamnèse columns + assigned doctor (1:1 with users)
//  - patient_conditions   multi-valued anamnèse answers (chronic illness, allergy, family history)
//  - answer_sources   who gave each anamnèse answer (patient / companion) and how (tap / sign / hand)
//  - companions       a patient's companion and consent
//  - signs            catalogue of the signs the app knows (built-in + vocabulary), FR/EN/AR
//  - sign_samples     recorded examples of a sign: per patient (home signs) or shared by the team
//  - consultations, consultation_entries   the medical history, one row per event
//  - share_codes, access_grants, access_log   consent + audit trail
//  - sessions         login sessions (token stored as SHA-256), shared by both server processes
//  - schema_migrations   versioned schema
// Integrity: foreign keys ON, CHECK constraints on enumerations, indexes on
// every foreign key, transactions for multi-table writes, WAL for concurrency.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const DIR = process.env.MURAFIQI_DATA || join(import.meta.dirname, 'data');
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
export const DB_FILE = process.env.MURAFIQI_DB || join(DIR, 'murafiqi.db');
export const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

const now = () => new Date().toISOString();
export const sha256 = s => createHash('sha256').update(String(s)).digest('hex');

// Runs fn inside one transaction: all writes succeed together or none do.
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ---- Schema, as numbered migrations --------------------------------------------------
const MIGRATIONS = [
  /* 1: core schema */ `
  CREATE TABLE users (
    id              INTEGER PRIMARY KEY,
    username        TEXT NOT NULL UNIQUE CHECK (length(username) BETWEEN 3 AND 30),
    name            TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
    role            TEXT NOT NULL CHECK (role IN ('patient', 'doctor', 'admin')),
    password_hash   TEXT NOT NULL,
    recovery_hash   TEXT NOT NULL,
    card_hash       TEXT,
    pictures_hash   TEXT,
    totp_secret     TEXT,
    totp_enabled    INTEGER NOT NULL DEFAULT 0 CHECK (totp_enabled IN (0, 1)),
    totp_last_step  INTEGER NOT NULL DEFAULT 0,
    totp_pending    TEXT,
    demo_seen       INTEGER NOT NULL DEFAULT 0 CHECK (demo_seen IN (0, 1)),
    created_at      TEXT NOT NULL,
    last_login_at   TEXT
  );
  CREATE TABLE doctors (
    user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    specialty   TEXT NOT NULL DEFAULT 'General practice',
    clinic      TEXT,
    accepting   INTEGER NOT NULL DEFAULT 1 CHECK (accepting IN (0, 1))
  );
  CREATE TABLE patients (
    user_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    assigned_doctor_id  INTEGER REFERENCES doctors(user_id) ON DELETE SET NULL,
    sex                 TEXT CHECK (sex IN ('male', 'female')),
    age_group           TEXT CHECK (age_group IN ('0-12', '13-17', '18-39', '40-64', '65+')),
    age_years           INTEGER CHECK (age_years BETWEEN 0 AND 120),
    blood_type          TEXT CHECK (blood_type IN ('A+','A−','B+','B−','AB+','AB−','O+','O−','unknown')),
    surgery             TEXT CHECK (surgery IN ('yes', 'no', 'unknown')),
    meds_now            TEXT CHECK (meds_now IN ('yes', 'no', 'unknown')),
    pregnant            TEXT CHECK (pregnant IN ('yes', 'no', 'unknown')),
    vaccines            TEXT CHECK (vaccines IN ('yes', 'no', 'unknown')),
    smoker              TEXT CHECK (smoker IN ('yes', 'no', 'unknown')),
    anamnesis_updated_at TEXT
  );
  CREATE INDEX idx_patients_doctor ON patients(assigned_doctor_id);
  CREATE TABLE patient_conditions (
    patient_id  INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    kind        TEXT NOT NULL CHECK (kind IN ('chronic', 'allergy', 'family')),
    code        TEXT NOT NULL,
    PRIMARY KEY (patient_id, kind, code)
  );
  CREATE TABLE answer_sources (
    patient_id  INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    question    TEXT NOT NULL,
    answered_by TEXT NOT NULL CHECK (answered_by IN ('patient', 'companion')),
    via         TEXT NOT NULL CHECK (via IN ('tap', 'sign', 'hand', 'scale')),
    PRIMARY KEY (patient_id, question)
  );
  CREATE TABLE companions (
    patient_id  INTEGER PRIMARY KEY REFERENCES patients(user_id) ON DELETE CASCADE,
    name        TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
    relation    TEXT NOT NULL,
    consent     INTEGER NOT NULL CHECK (consent IN (0, 1)),
    updated_at  TEXT NOT NULL
  );
  CREATE TABLE signs (
    code        TEXT PRIMARY KEY,
    icon        TEXT NOT NULL,
    label_en    TEXT NOT NULL,
    label_fr    TEXT NOT NULL,
    label_ar    TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('built_in', 'vocabulary')),
    description TEXT
  );
  CREATE TABLE sign_samples (
    id          INTEGER PRIMARY KEY,
    sign_code   TEXT NOT NULL REFERENCES signs(code),
    patient_id  INTEGER REFERENCES patients(user_id) ON DELETE CASCADE,   -- NULL = shared team sample
    recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    mirrored    INTEGER NOT NULL DEFAULT 0 CHECK (mirrored IN (0, 1)),
    features    TEXT NOT NULL CHECK (json_valid(features)),             -- 10 frames x 2 hands of landmark features
    created_at  TEXT NOT NULL
  );
  CREATE INDEX idx_samples_patient ON sign_samples(patient_id);
  CREATE INDEX idx_samples_sign ON sign_samples(sign_code);
  CREATE TABLE consultations (
    id              INTEGER PRIMARY KEY,
    patient_id      INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    doctor_id       INTEGER REFERENCES doctors(user_id) ON DELETE SET NULL,
    doctor_name     TEXT NOT NULL,
    companion_name  TEXT,
    created_at      TEXT NOT NULL
  );
  CREATE INDEX idx_consultations_patient ON consultations(patient_id, created_at);
  CREATE INDEX idx_consultations_doctor ON consultations(doctor_id);
  CREATE TABLE consultation_entries (
    id              INTEGER PRIMARY KEY,
    consultation_id INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    position        INTEGER NOT NULL,
    type            TEXT NOT NULL CHECK (type IN ('profile', 'pain', 'sign', 'doctor', 'rx', 'companion')),
    answered_by     TEXT CHECK (answered_by IN ('patient', 'companion')),
    data            TEXT NOT NULL CHECK (json_valid(data)),
    created_at      TEXT,
    UNIQUE (consultation_id, position)
  );
  CREATE INDEX idx_entries_consultation ON consultation_entries(consultation_id);
  CREATE TABLE share_codes (
    code        TEXT PRIMARY KEY,
    patient_id  INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    expires_at  INTEGER NOT NULL
  );
  CREATE TABLE access_grants (
    patient_id  INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    doctor_id   INTEGER NOT NULL REFERENCES doctors(user_id) ON DELETE CASCADE,
    expires_at  INTEGER NOT NULL,
    PRIMARY KEY (patient_id, doctor_id)
  );
  CREATE TABLE access_log (
    id          INTEGER PRIMARY KEY,
    patient_id  INTEGER NOT NULL REFERENCES patients(user_id) ON DELETE CASCADE,
    doctor_id   INTEGER REFERENCES doctors(user_id) ON DELETE SET NULL,
    doctor_name TEXT NOT NULL,
    action      TEXT NOT NULL,
    at          TEXT NOT NULL
  );
  CREATE INDEX idx_access_log_patient ON access_log(patient_id, at);
  CREATE TABLE sessions (
    token_hash  TEXT PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at  INTEGER NOT NULL
  );
  CREATE INDEX idx_sessions_user ON sessions(user_id);
  -- One-glance view of every patient, for doctors and reports
  CREATE VIEW v_patient_overview AS
    SELECT p.user_id AS patient_id, u.username, u.name, p.sex, p.age_group, p.blood_type,
           d.user_id AS doctor_id, du.name AS doctor_name,
           (SELECT COUNT(*) FROM consultations c WHERE c.patient_id = p.user_id) AS consultations,
           (SELECT MAX(created_at) FROM consultations c WHERE c.patient_id = p.user_id) AS last_consultation,
           (SELECT COUNT(*) FROM sign_samples s WHERE s.patient_id = p.user_id AND s.mirrored = 0) AS personal_signs,
           u.totp_enabled AS two_factor
    FROM patients p JOIN users u ON u.id = p.user_id
    LEFT JOIN doctors d ON d.user_id = p.assigned_doctor_id
    LEFT JOIN users du ON du.id = d.user_id;
  `
];

// The sign catalogue (kept in sync at start-up).
const SIGN_CATALOGUE = [
  ['yes', '👍', 'Yes', 'Oui', 'نعم', 'built_in', 'Thumb up, other fingers closed'],
  ['no', '👎', 'No', 'Non', 'لا', 'built_in', 'Thumb down, other fingers closed'],
  ['pain', '🤕', 'Pain', 'Douleur', 'ألم', 'built_in', 'Both index fingers pointing at each other, twice'],
  ['dizzy', '😵', 'Dizziness', 'Vertiges', 'دوخة', 'vocabulary', 'Hand circling near the head'],
  ['nausea', '🤮', 'Nausea', 'Nausée', 'غثيان', 'vocabulary', 'Hand on the belly, then the mouth'],
  ['head', '🧠', 'Head', 'Tête', 'الرأس', 'vocabulary', 'Point to the head'],
  ['stomach', '🤢', 'Stomach', 'Ventre', 'البطن', 'vocabulary', 'Circle on the belly'],
  ['chest', '💓', 'Chest', 'Poitrine', 'الصدر', 'vocabulary', 'Hand on the chest'],
  ['fever', '🌡️', 'Fever', 'Fièvre', 'حمى', 'vocabulary', 'Hand on the forehead'],
  ['cough', '😷', 'Cough', 'Toux', 'سعال', 'vocabulary', 'Fist to the mouth, head moves'],
  ['breathing', '💨', 'Difficulty breathing', 'Difficulté à respirer', 'صعوبة في التنفس', 'vocabulary', 'Hands on the chest, chest moves'],
  ['medicine', '💊', 'Medicine', 'Médicament', 'دواء', 'vocabulary', 'Pill to the mouth']
];

function migrate() {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)');
  const done = new Set(db.prepare('SELECT version FROM schema_migrations').all().map(r => r.version));
  MIGRATIONS.forEach((sql, i) => {
    if (done.has(i + 1)) return;
    tx(() => { db.exec(sql); db.prepare('INSERT INTO schema_migrations VALUES (?, ?)').run(i + 1, now()); });
  });
  const up = db.prepare(`INSERT INTO signs (code, icon, label_en, label_fr, label_ar, kind, description) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET icon = excluded.icon, label_en = excluded.label_en, label_fr = excluded.label_fr,
    label_ar = excluded.label_ar, kind = excluded.kind, description = excluded.description`);
  tx(() => SIGN_CATALOGUE.forEach(row => up.run(...row)));
}

// ---- Anamnèse: object <-> typed columns ------------------------------------------------
const SINGLE = { sex: 'sex', age: 'age_group', ageYears: 'age_years', blood: 'blood_type', surgery: 'surgery', meds: 'meds_now', pregnant: 'pregnant', vaccines: 'vaccines', smoke: 'smoker' };
const MULTI = { chronic: 'chronic', allergy: 'allergy', family: 'family' };

export function saveProfile(patientId, profile) {
  tx(() => {
    const cols = Object.values(SINGLE);
    const vals = Object.keys(SINGLE).map(k => profile[k] ?? null);
    db.prepare(`UPDATE patients SET ${cols.map(c => c + ' = ?').join(', ')}, anamnesis_updated_at = ? WHERE user_id = ?`).run(...vals, now(), patientId);
    db.prepare('DELETE FROM patient_conditions WHERE patient_id = ?').run(patientId);
    const ins = db.prepare('INSERT INTO patient_conditions (patient_id, kind, code) VALUES (?, ?, ?)');
    for (const [key, kind] of Object.entries(MULTI)) for (const code of profile[key] || []) ins.run(patientId, kind, code);
    db.prepare('DELETE FROM answer_sources WHERE patient_id = ?').run(patientId);
    const src = db.prepare('INSERT INTO answer_sources (patient_id, question, answered_by, via) VALUES (?, ?, ?, ?)');
    for (const [q, s] of Object.entries(profile._src || {})) src.run(patientId, q, s.by === 'companion' ? 'companion' : 'patient', ['tap', 'sign', 'hand', 'scale'].includes(s.via) ? s.via : 'tap');
  });
}
export function loadProfile(patientId) {
  const row = db.prepare('SELECT * FROM patients WHERE user_id = ?').get(patientId);
  if (!row || !row.anamnesis_updated_at) return null;
  const p = {};
  for (const [k, col] of Object.entries(SINGLE)) if (row[col] != null) p[k] = row[col];
  for (const [key, kind] of Object.entries(MULTI))
    p[key] = db.prepare('SELECT code FROM patient_conditions WHERE patient_id = ? AND kind = ? ORDER BY code').all(patientId, kind).map(r => r.code);
  const src = db.prepare('SELECT question, answered_by, via FROM answer_sources WHERE patient_id = ?').all(patientId);
  if (src.length) p._src = Object.fromEntries(src.map(s => [s.question, { by: s.answered_by, via: s.via }]));
  return p;
}

// ---- Users -------------------------------------------------------------------------------
export const userByName = username => db.prepare('SELECT * FROM users WHERE username = ?').get(username) || null;
export const userById = id => db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;

// Creates the user and its role row; patients get a doctor (chosen, or the least busy one).
export function createUser({ username, name, role, passwordHash, recoveryHash, doctorUsername }) {
  return tx(() => {
    const { lastInsertRowid: id } = db.prepare(`INSERT INTO users (username, name, role, password_hash, recovery_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(username, name, role, passwordHash, recoveryHash, now());
    if (role === 'doctor') db.prepare('INSERT INTO doctors (user_id) VALUES (?)').run(id);
    if (role === 'patient') {
      const chosen = doctorUsername && db.prepare(`SELECT d.user_id FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.username = ? AND d.accepting = 1`).get(doctorUsername);
      db.prepare('INSERT INTO patients (user_id, assigned_doctor_id) VALUES (?, ?)').run(id, chosen ? chosen.user_id : leastBusyDoctor());
    }
    return Number(id);
  });
}
// Load balancing: the accepting doctor with the fewest patients.
export function leastBusyDoctor() {
  return db.prepare(`SELECT d.user_id FROM doctors d LEFT JOIN patients p ON p.assigned_doctor_id = d.user_id
    WHERE d.accepting = 1 GROUP BY d.user_id ORDER BY COUNT(p.user_id), d.user_id LIMIT 1`).get()?.user_id ?? null;
}
// New doctors take patients who had none yet.
export function adoptOrphans() {
  const d = leastBusyDoctor();
  if (d) db.prepare('UPDATE patients SET assigned_doctor_id = ? WHERE assigned_doctor_id IS NULL').run(d);
}
export function updateUser(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length) db.prepare(`UPDATE users SET ${keys.map(k => k + ' = ?').join(', ')} WHERE id = ?`).run(...keys.map(k => fields[k]), id);
}
export function listDoctors() {
  return db.prepare(`SELECT u.username, u.name, d.specialty, d.clinic, COUNT(p.user_id) AS patients
    FROM doctors d JOIN users u ON u.id = d.user_id LEFT JOIN patients p ON p.assigned_doctor_id = d.user_id
    WHERE d.accepting = 1 GROUP BY d.user_id ORDER BY u.name`).all();
}
export function assignDoctor(patientId, doctorUsername) {
  const d = db.prepare(`SELECT d.user_id FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.username = ?`).get(doctorUsername);
  if (!d) return false;
  db.prepare('UPDATE patients SET assigned_doctor_id = ? WHERE user_id = ?').run(d.user_id, patientId);
  return true;
}
export const assignedDoctor = patientId => db.prepare(`SELECT u.id, u.username, u.name, d.specialty FROM patients p
  JOIN doctors d ON d.user_id = p.assigned_doctor_id JOIN users u ON u.id = d.user_id WHERE p.user_id = ?`).get(patientId) || null;
export const myPatients = doctorId => db.prepare(`SELECT username, name, sex, age_group, blood_type, consultations, last_consultation, personal_signs
  FROM v_patient_overview WHERE doctor_id = ? ORDER BY COALESCE(last_consultation, '') DESC, name`).all(doctorId);

// ---- Companion ---------------------------------------------------------------------------
export function setCompanion(patientId, c) {
  if (!c) return void db.prepare('DELETE FROM companions WHERE patient_id = ?').run(patientId);
  db.prepare(`INSERT INTO companions (patient_id, name, relation, consent, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(patient_id) DO UPDATE SET name = excluded.name, relation = excluded.relation, consent = excluded.consent, updated_at = excluded.updated_at`)
    .run(patientId, c.name, c.relation, c.consent ? 1 : 0, now());
}
export function getCompanion(patientId) {
  const c = db.prepare('SELECT name, relation, consent FROM companions WHERE patient_id = ?').get(patientId);
  return c ? { name: c.name, relation: c.relation, consent: !!c.consent } : null;
}

// ---- Signs -------------------------------------------------------------------------------
export const signCatalogue = () => db.prepare(`SELECT s.code, s.icon, s.label_en, s.label_fr, s.label_ar, s.kind, s.description,
  (SELECT COUNT(*) FROM sign_samples x WHERE x.sign_code = s.code AND x.patient_id IS NULL AND x.mirrored = 0) AS team_samples
  FROM signs s ORDER BY s.kind, s.code`).all();
const knownSign = code => !!db.prepare('SELECT 1 FROM signs WHERE code = ?').get(code);
function replaceSamples(patientId, recordedBy, samples) {
  tx(() => {
    db.prepare(patientId == null ? 'DELETE FROM sign_samples WHERE patient_id IS NULL' : 'DELETE FROM sign_samples WHERE patient_id = ?').run(...(patientId == null ? [] : [patientId]));
    const ins = db.prepare('INSERT INTO sign_samples (sign_code, patient_id, recorded_by, mirrored, features, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    for (const s of samples) if (knownSign(s.label)) ins.run(s.label, patientId, recordedBy, s.mirror ? 1 : 0, JSON.stringify(s.seq), now());
  });
}
export const setPersonalSigns = (patientId, samples) => replaceSamples(patientId, patientId, samples);
export const setTeamSigns = (userId, samples) => replaceSamples(null, userId, samples);
const toSamples = rows => rows.map(r => ({ label: r.sign_code, seq: JSON.parse(r.features), ...(r.mirrored ? { mirror: true } : {}) }));
export const personalSigns = patientId => toSamples(db.prepare('SELECT sign_code, features, mirrored FROM sign_samples WHERE patient_id = ? ORDER BY id').all(patientId));
export const teamSigns = () => toSamples(db.prepare('SELECT sign_code, features, mirrored FROM sign_samples WHERE patient_id IS NULL ORDER BY id').all());

// ---- Consultations (medical history) -----------------------------------------------------
export function addConsultation(patientId, doctor, entries, companionName) {
  return tx(() => {
    const { lastInsertRowid: cid } = db.prepare('INSERT INTO consultations (patient_id, doctor_id, doctor_name, companion_name, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(patientId, doctor.id, doctor.name, companionName || null, now());
    const ins = db.prepare('INSERT INTO consultation_entries (consultation_id, position, type, answered_by, data, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    entries.forEach((e, i) => ins.run(cid, i, e.type, e.by === 'companion' ? 'companion' : e.by === 'patient' ? 'patient' : null, JSON.stringify(e), e.time ? String(e.time) : null));
    return Number(cid);
  });
}
export function consultationsOf(patientId) {
  const cons = db.prepare('SELECT id, doctor_name, companion_name, created_at FROM consultations WHERE patient_id = ? ORDER BY created_at').all(patientId);
  const ent = db.prepare('SELECT data FROM consultation_entries WHERE consultation_id = ? ORDER BY position');
  return cons.map(c => ({ id: String(c.id), date: c.created_at, doctor: c.doctor_name, companion: c.companion_name ? { name: c.companion_name } : null,
    entries: ent.all(c.id).map(r => JSON.parse(r.data)) }));
}

// ---- Consent and audit --------------------------------------------------------------------
export function createShareCode(patientId, code, ms) {
  db.prepare('DELETE FROM share_codes WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO share_codes (code, patient_id, expires_at) VALUES (?, ?, ?)').run(code, patientId, Date.now() + ms);
}
// One use: the code is deleted as it is redeemed.
export function redeemShareCode(code) {
  return tx(() => {
    const row = db.prepare('SELECT patient_id, expires_at FROM share_codes WHERE code = ?').get(code);
    if (!row) return null;
    db.prepare('DELETE FROM share_codes WHERE code = ?').run(code);
    return row.expires_at >= Date.now() ? row.patient_id : null;
  });
}
export function grantAccess(patientId, doctorId, ms) {
  db.prepare(`INSERT INTO access_grants (patient_id, doctor_id, expires_at) VALUES (?, ?, ?)
    ON CONFLICT(patient_id, doctor_id) DO UPDATE SET expires_at = excluded.expires_at`).run(patientId, doctorId, Date.now() + ms);
}
// The assigned doctor always has access; any other doctor needs a valid grant.
export function canAccess(patientId, doctorId) {
  if (db.prepare('SELECT 1 FROM patients WHERE user_id = ? AND assigned_doctor_id = ?').get(patientId, doctorId)) return true;
  return !!db.prepare('SELECT 1 FROM access_grants WHERE patient_id = ? AND doctor_id = ? AND expires_at > ?').get(patientId, doctorId, Date.now());
}
export function logAccess(patientId, doctor, action) {
  db.prepare('INSERT INTO access_log (patient_id, doctor_id, doctor_name, action, at) VALUES (?, ?, ?, ?, ?)').run(patientId, doctor.id, doctor.name, action, now());
}
export const accessLogOf = patientId => db.prepare('SELECT doctor_name AS doctor, action AS what, at FROM access_log WHERE patient_id = ? ORDER BY id DESC LIMIT 30').all(patientId).reverse();

// ---- Sessions (hashed tokens, survive restarts, shared by both servers) -----------------
export function createSession(userId, token, ms) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha256(token), userId, Date.now() + ms);
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now(), userId);
}
export function sessionUser(token) {
  const s = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(sha256(token));
  return s && s.expires_at > Date.now() ? userById(s.user_id) : null;
}
export const endSession = token => db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
export const endAllSessions = userId => db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);

// ---- One-time import of the old data/users.json -------------------------------------------
function importJson() {
  const file = join(DIR, 'users.json');
  if (!existsSync(file) || db.prepare('SELECT COUNT(*) n FROM users').get().n) return;
  const old = JSON.parse(readFileSync(file, 'utf8'));
  const users = Object.values(old.users || {});
  // doctors first, so patients can be assigned to them
  for (const u of users.sort((a, b) => (a.role === 'doctor' ? -1 : 1) - (b.role === 'doctor' ? -1 : 1))) {
    const id = createUser({ username: u.username, name: u.name, role: u.role, passwordHash: u.password, recoveryHash: u.recovery });
    updateUser(id, { card_hash: u.card || null, pictures_hash: u.pictures || null, totp_secret: u.totp?.secret || null,
      totp_enabled: u.totp?.enabled ? 1 : 0, totp_last_step: u.totp?.lastStep || 0, demo_seen: u.demoSeen ? 1 : 0, created_at: u.created || now() });
    if (u.role !== 'patient') continue;
    if (u.profile) saveProfile(id, u.profile);
    if (u.companion) setCompanion(id, u.companion);
    if (u.signs?.length) setPersonalSigns(id, u.signs);
    for (const r of u.records || []) {
      const cid = addConsultation(id, { id: null, name: r.doctor }, r.entries || [], r.companion?.name);
      db.prepare('UPDATE consultations SET created_at = ? WHERE id = ?').run(r.date, cid);
    }
    for (const a of u.accessLog || []) db.prepare('INSERT INTO access_log (patient_id, doctor_id, doctor_name, action, at) VALUES (?, NULL, ?, ?, ?)').run(id, a.doctor, a.what, a.at);
  }
  renameSync(file, file + '.imported');  // keep the old file as a backup, never import twice
  console.log(`Imported ${users.length} account(s) from users.json into the database.`);
}

migrate();
try { importJson(); } catch (e) { console.error('Import of users.json skipped:', e.message); }
