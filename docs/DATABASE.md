# Murafiqi database

Murafiqi stores its data in **SQLite**, through the driver built into Node.js (`node:sqlite`): no extra package, one file (`data/murafiqi.db`, never committed). The code is in [`db.mjs`](../db.mjs).

## Entity-relationship diagram

```mermaid
erDiagram
    users ||--o| doctors : "is a"
    users ||--o| patients : "is a"
    doctors ||--o{ patients : "is assigned"
    patients ||--o{ patient_conditions : "has"
    patients ||--o{ answer_sources : "answered by"
    patients ||--o| companions : "may have"
    patients ||--o{ sign_samples : "records (home signs)"
    signs ||--o{ sign_samples : "examples of"
    users ||--o{ sign_samples : "recorded by"
    patients ||--o{ consultations : "has"
    doctors ||--o{ consultations : "writes"
    consultations ||--|{ consultation_entries : "contains"
    patients ||--o{ share_codes : "creates"
    patients ||--o{ access_grants : "consents"
    doctors ||--o{ access_grants : "receives"
    patients ||--o{ access_log : "audited"
    users ||--o{ sessions : "logs in"

    users {
        int id PK
        text username UK
        text name
        text role "patient | doctor | admin"
        text password_hash "scrypt"
        text recovery_hash "scrypt"
        text card_hash "scrypt (QR login card)"
        text pictures_hash "scrypt (3-picture code)"
        text totp_secret "2FA"
        int totp_enabled
    }
    doctors {
        int user_id PK,FK
        text specialty
        text clinic
        int accepting
    }
    patients {
        int user_id PK,FK
        int assigned_doctor_id FK
        text sex
        text age_group
        int age_years
        text blood_type
        text pregnant
        text smoker
    }
    patient_conditions {
        int patient_id PK,FK
        text kind PK "chronic | allergy | family"
        text code PK
    }
    signs {
        text code PK
        text icon
        text label_en
        text label_fr
        text label_ar
        text kind "built_in | vocabulary"
    }
    sign_samples {
        int id PK
        text sign_code FK
        int patient_id FK "NULL = team sample"
        text features "JSON landmarks"
    }
    consultations {
        int id PK
        int patient_id FK
        int doctor_id FK
        text created_at
    }
    consultation_entries {
        int id PK
        int consultation_id FK
        int position
        text type "pain | sign | doctor | rx | profile | companion"
        text answered_by
        text data "JSON"
    }
    access_log {
        int id PK
        int patient_id FK
        int doctor_id FK
        text action
        text at
    }
```

## Tables

| Table | Purpose |
|---|---|
| `users` | One row per account. Secrets are only stored as **scrypt hashes** (password, recovery code, login card, picture code); the 2FA secret enables TOTP codes |
| `doctors` | Doctor-specific data, one-to-one with `users` |
| `patients` | Patient-specific data: **the assigned doctor** and the anamnèse as **typed, validated columns** (sex, age, blood type, pregnancy, smoking…) |
| `patient_conditions` | Multi-valued anamnèse answers (chronic illnesses, allergies, family history), **normalised**: one row per condition, so they can be counted and queried |
| `answer_sources` | Who gave each anamnèse answer (patient or companion) and how (tap, sign, hand scale) |
| `companions` | The patient's companion and their **consent** |
| `signs` | **Catalogue of the signs** the app knows, with icon and labels in French, English and Arabic; `built_in` (👍 yes, 👎 no, 🤕 pain) or `vocabulary` |
| `sign_samples` | Recorded examples of a sign (hand-landmark features): **per patient** (home signs) or **shared by the team** (`patient_id` is NULL) |
| `consultations`, `consultation_entries` | The medical history: one consultation per visit, one entry per event (pain, sign, doctor message, ordonnance…) in order |
| `share_codes` | One-time consent codes (30 min) a patient shows a doctor |
| `access_grants` | 24-hour access a doctor received from a patient's code |
| `access_log` | **Audit trail**: every time a doctor opens a file or adds a consultation |
| `sessions` | Login sessions; the token is stored as **SHA-256**, so a stolen database cannot be used to log in |
| `schema_migrations` | Version of the schema; new versions are applied automatically at start-up |
| `v_patient_overview` (view) | One line per patient with doctor, number of consultations and personal signs |

## Design choices worth mentioning

- **Normalised (3rd normal form):** users / roles / anamnèse / conditions are separate tables, with no repeated data. JSON is used only where the structure is genuinely free-form (sign features, consultation event details), and SQLite checks it is valid (`json_valid`).
- **Integrity enforced by the database, not only the code:** foreign keys `ON`, `CHECK` constraints on every enumeration (role, sex, blood type, yes/no answers…), `UNIQUE` usernames, `ON DELETE CASCADE` so deleting an account removes all of its data (right to erasure).
- **Doctor assignment with load balancing:** a patient can choose their doctor at sign-up; otherwise the **least busy accepting doctor** is assigned. When the first doctor signs up, patients without a doctor are assigned to them. The assigned doctor opens the file directly; any other doctor needs the patient's one-time code.
- **Transactions:** multi-table writes (creating an account, saving an anamnèse, saving a consultation) run inside one transaction: everything is saved or nothing is.
- **Concurrency:** WAL journal mode and a busy timeout let the HTTP and HTTPS servers use the same database at the same time.
- **Indexes** on every foreign key and on the queries the app uses most (a patient's consultations by date). `tools/db-report.mjs` shows the query plan uses them.
- **Migrations:** numbered schema versions in `schema_migrations`; the old `users.json` was imported once, automatically, and kept as `users.json.imported`.
- **Privacy:** no secret is ever stored in clear; the report tool prints only aggregate and non-secret data.

## Tools

```
node tools/db-report.mjs
```

Prints integrity checks, row counts, users by role, doctors and their patients, the patient overview, the sign catalogue, the most common conditions (anonymous) and a query plan.

## Next steps

- Move to PostgreSQL when Murafiqi runs on a central server for several campaigns (same schema, same SQL).
- Encrypt the database file at rest, and the 2FA secrets with a server key.
- Sync campaign laptops to the central server (append-only consultations make merging simple).
