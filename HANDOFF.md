# Murafiqi (مرافقي) project handoff

## Project and purpose

Murafiqi (مرافقي, "my companion" in Arabic; formerly SignBridge) is a Tech for Inclusivity hackathon prototype (neoCedrus Hackathon, AUI) for mobile medical campaigns in rural Morocco. The idea came from a university medical campaign in Skoura (Fès-Meknès region), where doctors could not communicate with two Deaf patients during the diagnosis. The patients could not hear or speak, could not read or write, and used home signs that only their families understood. A misunderstanding at that moment can mean a wrong diagnosis or a wrong treatment.

Murafiqi gives the patient and the doctor a shared, picture-first way to communicate in both directions:

- **Patient to doctor:** a tap-only anamnèse (medical history), a medical body map, a pain scale, and sign recognition (built-in signs plus the patient's own home signs).
- **Doctor to patient:** messages shown as pictograms with a signer video or an animated avatar, like the interpreter on TV news, and an animated demonstration of the prescribed treatment.

The app suggests and records; it never diagnoses. Every important answer is confirmed by the patient, and the doctor sees who answered and how.

## History of the idea

1. A general sign-to-text app, briefly with a campus help desk example.
2. Narrowed to the medical campaign scenario: the first MVP (commit `14a0ece`) had two ASL demo signs (pain, dizziness), a simple body map and a doctor summary, in English, on one phone.
3. Renamed Murafiqi (مرافقي, "my companion") for the national launch in Morocco; guest access and two-step login added.
4. Version 2 (commit `a3be29b`): accounts, anamnèse, full diagnosis flow, avatar, ordonnance, shared medical file, companion support, offline queue, and French / English / Arabic.

## How to run it

Requirements: Node.js (no packages to install).

- **Laptop:** `node serve.mjs`, then open http://localhost:8080. The camera works on localhost.
- **Phones (same Wi-Fi or hotspot as the laptop):** phones only allow the camera over HTTPS. Create a self-signed certificate once:
  `openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj "/CN=signbridge"`
  then run `node serve.mjs --https` and open the `https://<laptop-ip>:8443` address it prints. Accept the certificate warning.
- The first load downloads the hand-tracking model and QR libraries from CDNs, so it needs internet once.
- Data is stored in a SQLite database on the laptop, `data/murafiqi.db` (never committed). Each copy of the project starts with an empty database. Run `node tools/db-report.mjs` to see its contents and health. Full design: `docs/DATABASE.md`.

## What the app does now

| Area | What it does |
|---|---|
| Accounts | Patient or doctor sign-up and login; forgotten password via a one-time recovery code; patients who cannot read log in with a printed QR card plus 3 secret pictures |
| Guest | "Continue as a guest" for a first visit; nothing is saved; the guest can create an account at the end and keep the anamnèse |
| Two-step login | Optional 2FA for private files: authenticator-app codes (TOTP, RFC 6238) after the password or card; free apps: Google / Microsoft Authenticator, Aegis, FreeOTP |
| Demo | After each login, "Watch the demo" or "Skip"; an animated tour (or `videos/demo.mp4` if added) |
| Step 1: Anamnèse | One question per screen, shown as text, pictograms and the avatar acting it out; answers by tap, by sign (👍 / 👎), or on a scale for exact age; sex, age, blood type, chronic illness, allergies, surgery, family history, medicines, pregnancy, vaccinations, smoking; saved to the patient's account; not read aloud unless the doctor chooses |
| Step 2: Diagnosis | Medical body map (adult man, adult woman, child; front and back) with detailed knee anatomy (bones, ACL/PCL, MCL/LCL, menisci); pain by faces or a 1–10 thermometer (drag, or raise / lower the hand in front of the camera); live sign recognition |
| Signs | 3 built-in agreed signs that need no recording: 👍 yes (thumb up), 👎 no (thumb down), 🤕 pain (index fingers toward each other, twice). "My signs": the patient records their own home sign for 11 key words, saved to their account and recognised on any doctor's device |
| Doctor to patient | Ready questions and instructions, or free text (typed or matched to ready phrases); shown with a pictogram, a caption and a signer video or the animated avatar; patient answers Yes / No / Understood |
| Ordonnance | The doctor builds the treatment (form, dose, moments of the day, meals, duration); the avatar demonstrates how and when to take each medicine, including what not to do; a teach-back check makes the patient show they understood |
| Doctors and patients | Every patient is assigned a doctor (chosen at sign-up, changeable, or the least busy doctor automatically). The assigned doctor sees the patient in "My patients" and opens the file without a code; other doctors need the patient's code |
| Medical file | The patient shares their file with a one-time code or QR; the doctor gets 24 h access to the anamnèse, companion, personal signs and past consultations, and saves the new consultation; the patient sees their timeline and who opened their file |
| Companion | The patient names a companion and gives consent; each consultation is "Me", "Companion" or "Alone" (private); the doctor sees which answers the companion gave |
| Doctor alerts | Not a diagnosis: pregnancy, medicine allergy, child or 65+ with a prescription, severe pain, chest pain with heart risk factors, breathing difficulty, "not understood", failed teach-back, answers given by the companion |
| Languages | French (default), English, Arabic (right-to-left), switchable in the header |
| Offline | Saves made without network are queued and sent when the connection returns; a service worker caches the app shell |

## Code map

This is buildless HTML, CSS and JavaScript with a small Node server. No framework, database or paid API.

| File | What it does |
|---|---|
| `index.html`, `style.css` | Page structure and the light-blue theme |
| `app.mjs` | All screens and flows: home steps, anamnèse, diagnosis, camera loop, sign recognition, doctor tab, ordonnance player, medical file, alerts, outbox |
| `account.mjs` | Login, sign-up, password reset, card + picture login, demo tour |
| `ui-i18n.mjs` | Interface translations (FR / EN / AR) and right-to-left switching |
| `i18n.mjs`, `profile.mjs`, `phrases.mjs`, `treatment.mjs` | Medical wording in three languages: signs, anamnèse questions, doctor phrases, ordonnance |
| `anatomy.mjs` | Body figures and regions, knee anatomy |
| `avatar.mjs` | The animated avatar: keyframes and 2-bone inverse kinematics for the arms |
| `signs.mjs` | Built-in sign rules (thumb up / down, pain; the original dizziness rule is kept but not active) |
| `classifier.mjs` | Few-shot nearest-neighbour recognition of recorded signs on MediaPipe hand landmarks |
| `clips.mjs`, `qr.mjs` | Signer video clips (IndexedDB or `videos/`), QR drawing and scanning |
| `serve.mjs`, `auth-api.mjs` | Static server (HTTP / HTTPS) and the REST API (accounts, 2FA, doctors / patients, signs, consultations, consent) |
| `db.mjs` | SQLite database: schema (15 tables + 1 view), migrations, data access, one-time import of the old JSON file |
| `tools/db-report.mjs`, `docs/DATABASE.md` | Database health report and documentation with the entity-relationship diagram |
| `sw.js` | Offline cache |

## Design decisions

- **Pictures first, text second.** Patient screens work without reading; text is there for companions and doctors.
- **Generated text never reaches the patient.** The patient only sees checked phrases, recorded signs or the avatar.
- **Video stays on the phone.** Hand tracking runs in the browser; camera frames are never sent anywhere.
- **Consent before access.** A doctor sees a patient's file only after the patient shares a code, and every access is logged for the patient.
- **Answers carry their source.** Each answer records whether the patient or the companion gave it, and whether by tap, sign or scale.
- **Security basics.** Passwords, recovery codes and card keys are stored as scrypt hashes; 5 wrong tries pause the account for one minute; share codes expire after 30 minutes and work once.

## Verification and limitations

- Tested in a desktop browser at phone size: all flows above, in all three languages, plus the API (login, reset, card login, consent, records). Tested with simulated hand data: thumb up / down recognition and rejection of unknown gestures.
- **Not yet tested with a real camera:** sign recognition, hand-controlled scales, QR scanning and video recording need checking on the demo phone.
- **Not yet tested fully offline:** the service worker could not run in the test browser.
- The built-in signs are common gestures, not verified Moroccan Sign Language (LSM). They must be validated with a Moroccan Deaf association.
- The avatar's gestures are pantomime, not sign language. Recorded LSM videos should replace them where possible.
- No measured real-world accuracy yet: no multi-signer evaluation exists.
- Prototype security only: self-signed certificate, local SQLite file, no email reset. A real deployment needs a proper TLS certificate, PostgreSQL (same schema) with encryption at rest, and compliance with Moroccan personal-data law (Law 09-08, CNDP).

## Next work

1. Rehearse the demo on the real phones: camera, thumb signs, pain thermometer by hand, card QR, share QR between two devices, and airplane mode on the laptop hotspot.
2. Bundle the MediaPipe model and QR libraries in the project so the app works with no internet at all, and keep the user logged in when the server cannot be reached.
3. Add an evaluation screen (leave-one-out accuracy, confusion matrix, speed on the phone) and an automated test suite (`npm test`).
4. Co-design the signs and pictures with Deaf people from the campaign community and a Moroccan Deaf association; record LSM videos for the doctor's phrases.
5. Collect consented examples across signers, angles and lighting; measure missed signs and false positives; move to a temporal model once there is enough data.
6. Link two devices live (doctor phone and patient tablet), and sync the campaign laptop's records to a central server when back online.
