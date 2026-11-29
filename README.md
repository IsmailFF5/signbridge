# Murafiqi · مرافقي
Visual, offline-first web app helping Deaf and non-literate patients communicate symptoms to doctors.


Mobile web app that helps a deaf patient tell a doctor where it hurts and what they feel.

- **Login without reading:** a patient makes a **login card** (My space → My login card): choose 3 secret pictures, then print the card with its QR code. To log in: "Log in with my card" → show the card to the camera → tap the 3 pictures in order. A helper can type the code printed under the QR instead.
- **Anamnèse, accessible:** each question is shown as text (doctor's language) + pictograms + the avatar acting it out; answers by tap, or by signing yes/no to the camera. Every answer remembers who gave it (patient or companion) and how (tap or sign).
- **Languages:** the whole interface is in French (default), English or Arabic (right-to-left), chosen in the header. Medical texts (body parts, signs, anamnèse, ordonnance) follow the same language. Translations live in `ui-i18n.mjs`.
- **Agreed signs (built in, no recording):** 👍 Yes = thumb up, 👎 No = thumb down, 🤕 Pain = both index fingers pointing at each other, twice. Chosen because they are understood just by seeing them; to be validated with a Moroccan deaf association. Detected from hand shape in `signs.mjs`.
- **Pain and age scales:** besides the faces, pain can be given on a 🌡️ thermometer from 1 to 10, and age (as an extra option) on a scale from 0 to 100. Drag the gauge with a finger, or tap "✋ Use my hand": raise or lower the index finger in front of the camera, and hold still 2 seconds to confirm.
- **My signs (home signs):** the patient records their own sign for 11 key words (yes, no, pain, head, stomach…). Saved in their account and used by the recognizer for that patient, on any doctor's device.
- **Companion:** the patient names a companion (relation + consent). Each consultation: "🧑 Me / 👪 Companion / 🔒 Alone". Answers given by the companion are tagged for the doctor; "Alone" is logged as a private consultation.
- **Shared medical file:** the patient taps "Share my file" → one-time code + QR (30 min). The doctor enters or scans it (Doctor tab → Patient file) and gets 24 h access: anamnèse, companion, personal signs, past consultations. "Save this consultation" adds it to the file. The patient sees their timeline (and can replay any treatment demo) and who opened their file.
- **Teach-back:** after "Understood" on an ordonnance, the patient must show how and when to take each medicine; mistakes are reported to the doctor.
- **Alerts for the doctor (not a diagnosis):** pregnancy, medicine allergy, child or 65+ with a prescription, severe pain, chest pain with heart risk factors, breathing difficulty, "not understood", failed teach-back, answers given by the companion.
- **Offline:** saves made without network are queued on the phone ("⏳ waiting to sync") and sent when the connection returns; a service worker keeps the app usable offline after the first visit.
- **Database (SQLite, built into Node.js):** 15 tables + 1 view: users, doctors, patients (each **assigned to a doctor**: chosen at sign-up or the least busy one), anamnèse as typed columns and normalised conditions, companions, **sign catalogue** and sign samples (personal and team), consultations, consent codes and grants, audit log, hashed sessions. Foreign keys, CHECK constraints, transactions, migrations, WAL. Diagram and details in [docs/DATABASE.md](docs/DATABASE.md); health report with `node tools/db-report.mjs`.
- **Guest access:** "Continue as a guest" on the login screen for a first visit without an account. Nothing is saved; at the end the guest can create an account and keep the anamnèse they just filled.
- **Two-step login (2FA) for private files:** in My space → Security (patients) or the Doctor tab (doctors). Scan a QR code with a free authenticator app (Google Authenticator, Microsoft Authenticator, Aegis, FreeOTP); after the password or card, the app's 6-digit code is required. Standard TOTP (RFC 6238), works offline on the phone. (SMS codes would need a paid provider.)
- **Accounts:** log in with a username and password, or create an account as a **Patient** or a **Doctor**. At sign-up the app shows a one-time **recovery code**; "Forgot password?" uses it to set a new password (and gives a new code). Accounts and medical data are stored in a SQLite database on the laptop, `data/murafiqi.db` (see [docs/DATABASE.md](docs/DATABASE.md)); secrets are stored only as hashes. Prototype only: no email reset.
- **Demo after login:** "Watch the demo" or "Skip". The demo is an animated tour (different for patients and doctors). Drop a real screen recording at `videos/demo.mp4` and it plays instead.
- **Welcome:** "Bienvenue, Amina 👋" for patients, "Bienvenue, Dr El Amrani 👋" for doctors.
- **Anamnèse first (patients):** sex, age, blood type, chronic diseases, allergies, past surgery, family history, current medicine, pregnancy, vaccinations, smoking. Saved to the patient's account, so it is filled only once.
- **Patient information first:** tap-only form (sex, age group, chronic diseases, allergies, current medicine, pregnancy, smoking). It picks the body figure: adult man, adult woman, or child (0–12).
- **Show where it hurts:** front/back anatomical body map → detailed knee anatomy (bones, ACL/PCL, MCL/LCL, menisci) → pain level 0–10.
- **Sign to the doctor:** live hand tracking (MediaPipe) on the front or rear camera. Built-in ASL signs: Pain, Dizziness. Any other sign (LSM or a patient's home sign) works after recording samples in **Teach signs**.
- **Doctor → patient (TV-news style):** in the Doctor tab, tap a ready question or instruction, or type a free message. The patient screen shows a big pictogram, a caption, and a signer video in the corner, like a news interpreter. The patient answers by tapping Yes / No / Don't know or Understood / Not understood.
- **Ordonnance (treatment demo):** in the Doctor tab, add each medicine: how to take it (swallow with water, dissolve then drink, chew, syrup, eye drops, cream, inhaler), how many, when (morning / noon / evening / bedtime), before or after meals, and for how many days. "Show the treatment to the patient" plays a step-by-step demo: the doll takes the medicine the right way and the right number of times, acts out the moment of the day (waking up, eating, going to sleep), shows a red ✕ for mistakes (e.g. swallowing a tablet that must be dissolved), and a calendar for the duration. The patient answers Understood / Not understood. Logic in `treatment.mjs`.
- **Animated doll (avatar):** when no signer video exists for a message, a cartoon interpreter acts it out (lie down, open your mouth, drink water, take a pill, fever, breathe, press here…). It is a visual aid made of simple gestures, not certified sign language; recorded LSM videos always play first. Gestures live in `avatar.mjs` (`ACTIONS`), one list of keyframes per message.
- **Typed messages:** "please lie down", "Allongez-vous" or "استلقِ" are recognised as the ready message "Lie down", in French, English or Arabic.
- **Sign videos (team):** a signer records each message once with the phone camera. Clips stay on that phone; ⬇ saves a file you can copy into `videos/` (named like `q-fever.mp4`) so every phone gets it. A free-text message plays the clips of the known words it contains, one after the other.
- **Doctor tab:** every answer as a sentence in French, English or Arabic, read aloud automatically or with 🔊.

## Run

On the laptop (camera works on localhost):

```
node serve.mjs
```

Open http://localhost:8080

On a phone (same Wi-Fi or hotspot as the laptop; phones need HTTPS for the camera):

```
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj "/CN=signbridge"
node serve.mjs --https
```

Open the `https://<laptop-ip>:8443` address it prints, then accept the certificate warning.

The first time it loads, hand tracking downloads its model from the internet (CDN).

## Teaching signs

1. Teach signs → pick a word → Record → sign during the 1.5 s capture.
2. Record each sign 5+ times, with 2–3 different people.
3. Test live. If signs are missed, move Sensitivity toward loose; if wrong signs fire, move it toward strict. The status line shows the closest sign and its distance.
4. **Export signs** saves the recordings to a file; **Import signs** loads them on another phone.

## Files

| File | What it does |
| --- | --- |
| `app.mjs` | Screens, camera, live recognition loop, doctor log, speech |
| `anatomy.mjs` | Man/woman/child body figures, body map regions and knee anatomy (add new detailed regions in `DETAILS`) |
| `profile.mjs` | Patient information questions and their fr/en/ar wording |
| `classifier.mjs` | Learn-by-example sign recognizer (nearest neighbour on hand landmarks) |
| `signs.mjs` | Hand-written ASL detectors for Pain and Dizziness |
| `i18n.mjs` | Words and sentences in fr/en/ar |
| `serve.mjs` | Local static server (HTTP, or HTTPS for phones) |
| `db.mjs` | SQLite schema, migrations and data access |
| `auth-api.mjs` | REST API: accounts, 2FA, doctors and patients, signs, consultations, consent |
| `tools/db-report.mjs` | Database health report |
| `backup-before-claude/` | The team's files before this rewrite |
