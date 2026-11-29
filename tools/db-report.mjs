// Prints a health report of the Murafiqi database (no secrets are printed).
//   node tools/db-report.mjs
import { db, DB_FILE } from '../db.mjs';

const line = (t = '') => console.log(t);
const table = rows => rows.length ? console.table(rows) : line('  (empty)');

line(`Murafiqi database: ${DB_FILE}`);
line(`SQLite ${db.prepare('SELECT sqlite_version() AS v').get().v} · schema version ${db.prepare('SELECT MAX(version) AS v FROM schema_migrations').get().v}`);
line(`journal_mode=${db.prepare('PRAGMA journal_mode').get().journal_mode} · foreign_keys=${db.prepare('PRAGMA foreign_keys').get().foreign_keys ? 'ON' : 'OFF'}`);

line('\nIntegrity');
line(`  integrity_check: ${db.prepare('PRAGMA integrity_check').get().integrity_check}`);
const fk = db.prepare('PRAGMA foreign_key_check').all();
line(`  foreign_key_check: ${fk.length ? fk.length + ' problem(s)' : 'ok'}`);

line('\nTables (rows)');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
table(tables.map(t => ({ table: t.name, rows: db.prepare(`SELECT COUNT(*) AS n FROM "${t.name}"`).get().n })));

line('\nUsers by role');
table(db.prepare('SELECT role, COUNT(*) AS users, SUM(totp_enabled) AS with_2fa, SUM(card_hash IS NOT NULL) AS with_card FROM users GROUP BY role').all());

line('\nDoctors and their patients');
table(db.prepare(`SELECT u.name AS doctor, d.specialty, COUNT(p.user_id) AS patients
  FROM doctors d JOIN users u ON u.id = d.user_id LEFT JOIN patients p ON p.assigned_doctor_id = d.user_id GROUP BY d.user_id`).all());

line('\nPatients (view v_patient_overview)');
table(db.prepare('SELECT name, sex, age_group, blood_type, doctor_name, consultations, personal_signs, two_factor FROM v_patient_overview').all());

line('\nSign catalogue');
table(db.prepare(`SELECT s.code, s.icon, s.kind, s.label_fr,
  (SELECT COUNT(*) FROM sign_samples x WHERE x.sign_code = s.code AND x.patient_id IS NULL AND x.mirrored = 0) AS team_samples,
  (SELECT COUNT(*) FROM sign_samples x WHERE x.sign_code = s.code AND x.patient_id IS NOT NULL AND x.mirrored = 0) AS personal_samples
  FROM signs s ORDER BY s.kind, s.code`).all());

line('\nMost common chronic conditions (anonymous)');
table(db.prepare(`SELECT code AS condition, COUNT(*) AS patients FROM patient_conditions WHERE kind = 'chronic' AND code NOT IN ('none', 'unknown') GROUP BY code ORDER BY patients DESC LIMIT 5`).all());

line('\nQuery plan check: opening a patient file uses the index');
for (const r of db.prepare("EXPLAIN QUERY PLAN SELECT * FROM consultations WHERE patient_id = 1 ORDER BY created_at").all()) line('  ' + r.detail);
