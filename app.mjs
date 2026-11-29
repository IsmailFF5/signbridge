import { recognize, BUILT_IN } from './signs.mjs';
import { setUiLang, UI_LANGS } from './ui-i18n.mjs';
import { CONCEPTS, LANGS, UI, fill } from './i18n.mjs';
import { bodySvg, regionName, hasDetail, detailSvg, structures, structureName } from './anatomy.mjs';
import * as learned from './classifier.mjs';
import { QUESTIONS, visibleQuestions, bodyType, isComplete, profileText } from './profile.mjs';
import { PHRASES, ANSWERS, glossFor, matchPhrase } from './phrases.mjs';
import * as clips from './clips.mjs';
import { dollSvg, perform } from './avatar.mjs';
import { api, currentUser, logout, showAuth, demo, firstName, cardSetup, securitySetup } from './account.mjs';
import { qrSvg, scanQr } from './qr.mjs';
import { FORMS, DOSES, TIMES, FOOD, DAYS, medText, rxTitle, demoSteps, panelHtml } from './treatment.mjs';

const $ = id => document.getElementById(id);
const stage = $('step'), capture = $('capture'), video = $('video'), overlay = $('overlay');

// ---- Preferences (per device, optional) --------------------------------------
// speakAnamnesis: the medical history is private, so it is never read aloud unless the doctor turns this on.
// uiLang: language of the screens; lang: language of the doctor's log and voice (follows uiLang unless the doctor changes it).
const prefs = { uiLang: 'fr', lang: 'fr', autoSpeak: true, speakAnamnesis: false, sensitivity: 3 };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('signbridge.prefs') || '{}')); } catch {}
const savePrefs = () => { try { localStorage.setItem('signbridge.prefs', JSON.stringify(prefs)); } catch {} };

// ---- Consultation log (what the doctor sees) -----------------------------------
let entries = [];
function entryText(e, lang) {
  if (e.type === 'sign') return fill(UI.signs[lang], CONCEPTS[e.concept][lang]);
  if (e.type === 'profile') return profileText(e.profile, lang);
  if (e.type === 'companion') {
    const rel = RELATIONS[e.relation]?.[lang] || '';
    return e.mode === 'private'
      ? { en: 'Private consultation: the patient chose to be alone.', fr: 'Consultation privée : le patient a choisi d\'être seul.', ar: 'استشارة خاصة: اختار المريض أن يكون وحده.' }[lang]
      : { en: 'Companion present: ', fr: 'Accompagnant présent : ', ar: 'المرافق حاضر: ' }[lang] + e.name + (rel ? ' (' + rel + ')' : '');
  }
  if (e.type === 'rx') {
    const sep = lang === 'fr' ? ' : ' : ': ';
    let text = rxTitle[lang] + sep + e.meds.map((m, i) => (e.meds.length > 1 ? (i + 1) + ') ' : '') + medText(m, lang)).join(' ');
    if (e.answer) text += ' → ' + WHO.patient[lang] + sep + ANSWERS.instruction.find(a => a.id === e.answer)[lang];
    if (e.teachBack) text += ' — ' + (e.teachBack.ok ? { en: 'Teach-back: correct ✓', fr: 'Vérification : correcte ✓', ar: 'التحقق: صحيح ✓' }[lang]
      : { en: 'Teach-back: mistakes on ', fr: 'Vérification : erreurs sur ', ar: 'التحقق: أخطاء في ' }[lang] + e.teachBack.wrong.join(', '));
    return text;
  }
  if (e.type === 'doctor') {
    const sep = lang === 'fr' ? ' : ' : ': ';
    const msg = e.phrase ? PHRASES.find(p => p.id === e.phrase)[lang] : e.text;
    let text = WHO.doctor[lang] + sep + msg;
    if (e.answer) text += ' → ' + WHO.patient[lang] + sep + ANSWERS[e.kind].find(a => a.id === e.answer)[lang];
    return text;
  }
  let text = fill(UI.painAt[lang], regionName(e.region, lang));
  if (e.structure) text += ' — ' + structureName(e.region, e.structure, lang);
  if (e.level != null) text += ', ' + fill(UI.level[lang], e.level);
  return text + '.';
}
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS[prefs.lang].speech;
  const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefs.lang));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
const WHO = { doctor: { en: 'Doctor', fr: 'Médecin', ar: 'الطبيب' }, patient: { en: 'Patient', fr: 'Patient', ar: 'المريض' } };
function addEntry(entry, silent = false) {
  entry.time = new Date();
  entry.by ??= responder;
  entries.push(entry);
  renderLog();
  if (prefs.autoSpeak && !silent) speak(entryText(entry, prefs.lang));
}
function renderLog() {
  const log = $('log');
  log.replaceChildren();
  for (const e of [...entries].reverse()) {
    const li = document.createElement('li');
    const icon = e.type === 'sign' ? CONCEPTS[e.concept].icon : e.type === 'profile' ? '🗂️' : e.type === 'doctor' ? '🩺' : e.type === 'rx' ? '📝' : e.type === 'companion' ? '👪' : '📍';
    const text = entryText(e, prefs.lang);
    li.innerHTML = '<span class="icon" aria-hidden="true">' + icon + '</span><span class="text"' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '></span>';
    li.querySelector('.text').textContent = text;
    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = e.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ({ sign: ' · sign', profile: ' · patient form' + (prefs.speakAnamnesis ? '' : ' · 🔇 not read aloud, tap 🔊 to listen'), pain: ' · body map', doctor: ' · to patient', rx: ' · ordonnance', companion: ' · companion' }[e.type] || '') + (e.by === 'companion' && e.type !== 'companion' ? ' · 👪 answered by companion' : '');
    li.querySelector('.text').append(time);
    const btn = document.createElement('button');
    btn.className = 'quiet small';
    btn.textContent = '🔊';
    btn.setAttribute('aria-label', 'Read aloud');
    btn.onclick = () => speak(text);
    li.append(btn);
    log.append(li);
  }
  $('empty').hidden = entries.length > 0;
  $('badge').hidden = entries.length === 0;
  $('badge').textContent = entries.length;
  renderAlerts();
}

// ---- Screens -----------------------------------------------------------------
function render(title, html, controls = []) {
  stage.replaceChildren();
  if (title) {
    const h = document.createElement('h2');
    h.textContent = title;
    stage.append(h);
  }
  stage.insertAdjacentHTML('beforeend', html);
  if (controls.length) {
    const actions = document.createElement('div');
    actions.className = 'actions';
    controls.forEach(([label, action], i) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = action;
      if (i) b.className = 'quiet';
      actions.append(b);
    });
    stage.append(actions);
  }
}
const tapable = (selector, attr, handler) => {
  for (const node of stage.querySelectorAll(selector)) {
    const go = () => handler(node.getAttribute(attr));
    node.onclick = go;
    node.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  }
};

let user = null; // the logged-in account
const hello = () => 'Bienvenue, ' + firstName(user) + ' 👋';

// ---- Who is answering: the patient, their companion, or a private consultation ----
let responder = 'patient';      // 'patient' | 'companion'
let companionMode = null;       // null (not asked) | 'with' | 'private'
const companionOf = () => (user?.role === 'patient' ? user.companion : linked?.companion) || null;
const RELATIONS = {
  mother: { icon: '👩', en: 'Mother', fr: 'Mère', ar: 'الأم' }, father: { icon: '👨', en: 'Father', fr: 'Père', ar: 'الأب' },
  daughter: { icon: '👧', en: 'Daughter', fr: 'Fille', ar: 'البنت' }, son: { icon: '👦', en: 'Son', fr: 'Fils', ar: 'الابن' },
  sister: { icon: '👩', en: 'Sister', fr: 'Sœur', ar: 'الأخت' }, brother: { icon: '👨', en: 'Brother', fr: 'Frère', ar: 'الأخ' },
  spouse: { icon: '💑', en: 'Spouse', fr: 'Conjoint(e)', ar: 'الزوج/الزوجة' }, other: { icon: '🧑', en: 'Other', fr: 'Autre', ar: 'آخر' }
};
function companionBar() {
  const c = companionOf();
  if (!c?.consent) return '';
  return '<div class="who" role="group" aria-label="Who is answering">' +
    '<button data-who="patient" aria-pressed="' + (companionMode !== 'private' && responder === 'patient') + '">🧑 Me</button>' +
    '<button data-who="companion" aria-pressed="' + (responder === 'companion') + '">👪 ' + esc(c.name.split(' ')[0]) + '</button>' +
    '<button data-who="private" aria-pressed="' + (companionMode === 'private') + '">🔒 Alone</button></div>';
}
function wireCompanionBar() {
  for (const b of stage.querySelectorAll('[data-who]')) b.onclick = () => {
    const c = companionOf(), w = b.dataset.who;
    const mode = w === 'private' ? 'private' : 'with';
    if (mode !== companionMode) addEntry({ type: 'companion', mode, name: c.name, relation: c.relation }, true);
    companionMode = mode;
    responder = w === 'companion' ? 'companion' : 'patient';
    home();
  };
}

// ---- Home -------------------------------------------------------------------
function home() {
  stopCamera();
  const isPatient = user.role === 'patient' && !user.guest;
  const team = '<div class="actions"><button id="goTeach" class="quiet small">Teach signs (team)</button><button id="goVideos" class="quiet small">Sign videos (team)</button></div>';
  const tools = isPatient ? '<h2 class="space">My space</h2><div class="cards three">' +
    '<button class="card small" id="goFile"><span class="big" aria-hidden="true">📁</span>My medical file</button>' +
    '<button class="card small" id="goSigns"><span class="big" aria-hidden="true">✋</span>My signs</button>' +
    '<button class="card small" id="goCompanion"><span class="big" aria-hidden="true">👪</span>My companion</button>' +
    '<button class="card small" id="goCard"><span class="big" aria-hidden="true">💳</span>My login card</button>' +
    '<button class="card small" id="goSecurity"><span class="big" aria-hidden="true">🔐</span>Security (2FA)' + (user.twoFactor ? ' ✅' : '') + '</button></div>'
    : user.guest ? '<div class="guest-note"><span aria-hidden="true">👤</span><div><b>Guest visit</b><small>Nothing is saved after you leave. Create an account to keep your medical file.</small></div><button class="small" id="guestSignup">Create my account</button></div>' : '';
  const done = isComplete(profile);
  const opt = id => QUESTIONS.find(q => q.id === id)?.options.find(o => o.id === profile[id]);
  const summary = done ? opt('sex').icon + ' ' + opt('sex')[prefs.lang] + ' · ' + opt('age')[prefs.lang] + (opt('blood') ? ' · 🩸 ' + opt('blood')[prefs.lang] : '') : '';
  const intro = done ? '' : '<p class="note">' + (isPatient
    ? 'Start with your anamnèse (medical history). Each question is shown, signed by the avatar, and answered with a tap or a sign.'
    : (linked ? 'Start with ' + esc(linked.name) + '\'s anamnèse.' : 'Start with the patient\'s anamnèse (medical history). The patient taps or signs the answers.')) + '</p>';
  const doc = user.role === 'patient' && !user.guest ? '<div class="my-doctor"><span aria-hidden="true">🩺</span><span>' + (user.doctor ? 'My doctor: Dr ' + esc(user.doctor.name) : 'No doctor assigned yet') + '</span><button class="quiet small" id="changeDoctor">' + (user.doctor ? 'Change' : 'Choose') + '</button></div>' : '';
  render('', '<h1>' + hello() + '</h1>' + doc + companionBar() + intro +
    '<h2>' + (isPatient ? 'Your consultation' : 'Consultation') + '</h2><div class="steps">' +
    '<button class="step-card' + (done ? ' done' : ' current') + '" id="goForm"><span class="step-num">' + (done ? '✓' : '1') + '</span><span class="big" aria-hidden="true">📋</span>' +
      '<span class="step-text"><b>1. Anamnèse</b><small>' + (done ? 'Completed · ' + summary + ' · tap to review' : 'Medical history: start here') + '</small></span></button>' +
    '<button class="step-card' + (done ? ' current' : ' locked') + '" id="goDiag"' + (done ? '' : ' disabled') + '><span class="step-num">2</span><span class="big" aria-hidden="true">🩺</span>' +
      '<span class="step-text"><b>2. Diagnosis</b><small>' + (done ? 'Show where it hurts · sign to the doctor' : 'Available after the anamnèse') + '</small></span></button>' +
    '</div>' + tools + team);
  $('goDiag').onclick = () => diagnosis();
  if ($('goForm')) $('goForm').onclick = () => form(0);
  if (isPatient) {
    $('goFile').onclick = () => myFile();
    $('goSigns').onclick = () => mySigns();
    $('goCompanion').onclick = () => companionSetup();
    $('goCard').onclick = () => cardSetup(stage, user, home);
    $('goSecurity').onclick = () => securitySetup(stage, user, u => { user = u; home(); });
  }
  if ($('guestSignup')) $('guestSignup').onclick = () => guestToAccount();
  if ($('changeDoctor')) $('changeDoctor').onclick = () => chooseDoctor();
  $('goTeach').onclick = () => teach();
  $('goVideos').onclick = () => videos();
  wireCompanionBar();
}

// ---- Step 2: diagnosis -------------------------------------------------------------
function diagnosis() {
  stopCamera();
  render('Diagnosis', '<p class="eyebrow">Step 2 of 2</p><p class="note">Tell the doctor what you feel. You can do both, as many times as you need.</p>' +
    '<div class="cards"><button class="card" id="goPain"><span class="big" aria-hidden="true">🧍</span>Show where it hurts<small>Body, exact spot, how much</small></button>' +
    '<button class="card" id="goSign"><span class="big" aria-hidden="true">🤟</span>Sign to the doctor<small>The camera reads your signs</small></button></div>',
    [['← Back', home]]);
  $('goPain').onclick = () => bodyMap();
  $('goSign').onclick = () => live();
}

// ---- Anamnèse: one question per screen, shown + signed by the avatar --------------
let profile = {};
function form(step) {
  const questions = visibleQuestions(profile);
  if (step >= questions.length) return formDone();
  const q = questions[step];
  const L = prefs.lang;
  const chosen = id => q.multi ? (profile[q.id] || []).includes(id) : profile[q.id] === id;
  const yesNo = q.options.some(o => o.id === 'yes') && q.options.some(o => o.id === 'no');
  stopCamera();
  render(q.title,
    '<p class="eyebrow">Anamnèse · ' + (step + 1) + ' / ' + questions.length + (responder === 'companion' ? ' · 👪 companion answering' : '') + '</p>' +
    '<div class="progress" aria-label="Question ' + (step + 1) + ' of ' + questions.length + '">' + questions.map((_, i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="ask"><div class="ask-doll">' + dollSvg() + '</div><div class="ask-text"' + (L === 'ar' ? ' dir="rtl"' : '') + '><b>' + esc(q.label[L]) + ' ?</b>' +
      (q.multi ? '<small>Tap all that apply.</small>' : '') + '<button class="quiet small" id="askAgain">↻ Sign it again</button></div></div>' +
    '<div class="options' + (q.compact ? ' compact' : '') + '">' + q.options.map(o =>
      '<button class="option" data-option="' + o.id + '" aria-pressed="' + chosen(o.id) + '"><span class="big" aria-hidden="true">' + o.icon + '</span>' + esc(o[L]) + '</button>').join('') + '</div>' +
    (yesNo ? '<button class="quiet sign-answer" id="signAnswer">🤟 Answer with a sign: 👍 yes / 👎 no</button>' : '') +
    (q.id === 'age' ? '<button class="quiet sign-answer" id="ageScale">📏 Choose the exact age on a scale (drag or ✋ hand)</button>' : ''),
    [['Next', () => form(step + 1)], ['Back', () => step ? form(step - 1) : home()]]);
  stage.querySelector('.actions button').disabled = q.multi ? !(profile[q.id] || []).length : !profile[q.id];
  const token = ++tvToken, doll = stage.querySelector('.doll');
  const signQ = () => perform(doll, q.gesture || 'talk', { question: true, alive: () => token === tvToken });
  signQ();
  $('askAgain').onclick = signQ;
  const mark = via => { profile._src = { ...(profile._src || {}), [q.id]: { by: responder, via } }; };
  const choose = (id, via = 'tap') => {
    if (!q.multi) {
      profile[q.id] = id;
      mark(via);
      for (const other of QUESTIONS) if (other.when && !other.when(profile)) delete profile[other.id];
      form(step + 1);
      return;
    }
    const opt = q.options.find(o => o.id === id);
    let list = profile[q.id] || [];
    if (list.includes(id)) list = list.filter(x => x !== id);
    else list = opt.exclusive ? [id] : [...list.filter(x => !q.options.find(o => o.id === x)?.exclusive), id];
    profile[q.id] = list;
    mark(via);
    form(step);
  };
  for (const b of stage.querySelectorAll('[data-option]')) b.onclick = () => choose(b.dataset.option);
  if (q.id === 'age') $('ageScale').onclick = () => scalePicker({ title: 'Age', min: 0, max: 100, value: profile.ageYears ?? 30, kind: 'age',
    onBack: () => form(step), onDone: (v, via) => {
      profile.ageYears = v;
      choose(v <= 12 ? '0-12' : v <= 17 ? '13-17' : v <= 39 ? '18-39' : v <= 64 ? '40-64' : '65+', via === 'hand' ? 'sign' : 'tap');
    } });
  if (yesNo) $('signAnswer').onclick = () => {
    $('signAnswer').textContent = 'Sign YES or NO to the camera…';
    $('signAnswer').disabled = true;
    startCamera('answer');
    let last = null, streak = 0, lastEval = 0;
    onFrame = time => {
      if (purpose !== 'answer' || time - lastEval < 200) return;
      lastEval = time;
      const recent = frames.filter(f => time - f.time <= 1500);
      const built = recent.length >= 10 ? recognize(recent.map(f => f.hands), aspect()) : null;
      const r = learned.classify(learned.sample(frames, aspect()), prefs.sensitivity);
      const label = ['yes', 'no'].includes(built) ? built : ['yes', 'no'].includes(r?.label) ? r.label : null;
      streak = label && label === last ? streak + 1 : 1;
      last = label;
      $('cameraStatus').textContent = label ? CONCEPTS[label].icon + ' …' : '👍 = yes · 👎 = no';
      if (label && (built || streak >= 3)) { onFrame = null; choose(label, 'sign'); }
    };
  };
}
async function formDone() {
  entries = entries.filter(e => e.type !== 'profile');
  addEntry({ type: 'profile', profile: structuredClone(profile) }, !prefs.speakAnamnesis);
  let saved = '';
  if (user.guest) saved = ' Guest visit: it is not saved after you leave.';
  else if (user.role === 'patient') {
    try { user = (await api('me/profile', { method: 'PUT', data: { profile } })).user; saved = ' It is saved in your file for next time.'; }
    catch { outbox.push({ path: 'me/profile', method: 'PUT', data: { profile } }); saved = ' (No connection: it will be saved automatically when the connection is back.)'; }
  }
  render('Thank you ✓', '<p class="thanks" aria-hidden="true">🙏</p><p class="note center">The anamnèse is done and sent to the doctor.' + saved + '</p>',
    [['Next step: Diagnosis ▶', diagnosis], ['Review the anamnèse', () => form(0)]]);
}

// Pain flow: body region -> (anatomy detail) -> intensity -> doctor log.
let pain = {};
function bodyMap(view = pain.view || 'front') {
  stopCamera();
  pain.view = view;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const picked = pain.region && pain.region.startsWith(view) ? cap(regionName(pain.region, prefs.lang)) : 'Tap where it hurts';
  render('Where does it hurt?',
    '<div class="views"><button class="quiet small" data-view="front" aria-pressed="' + (view === 'front') + '">Front side</button>' +
    '<button class="quiet small" data-view="back" aria-pressed="' + (view === 'back') + '">Back side</button></div>' +
    bodySvg(view, pain.region, true, bodyType(profile)) + '<p class="picked">' + picked + '</p>',
    [['Next', () => hasDetail(pain.region) ? detail() : intensity()], ['Back', diagnosis]]);
  stage.querySelector('.actions button').disabled = !(pain.region && pain.region.startsWith(view));
  tapable('[data-region]', 'data-region', id => { pain.region = id; pain.structure = undefined; bodyMap(view); stage.querySelector('[data-region="' + id + '"]')?.focus(); });
  for (const b of stage.querySelectorAll('[data-view]')) b.onclick = () => bodyMap(b.dataset.view);
}

function detail() {
  const name = pain.structure ? structureName(pain.region, pain.structure, prefs.lang) : 'Tap the exact spot, or skip';
  render('Where in the ' + regionName(pain.region, prefs.lang) + '?',
    detailSvg(pain.region, pain.structure) +
    '<div class="legend"><span><i style="background:#efe4cc"></i>Bone</span><span><i style="background:#e9a19c"></i>Ligament</span><span><i style="background:#9ec5e8"></i>Meniscus</span></div>' +
    '<p class="picked">' + name + '</p>',
    [['Next', intensity], ['Not sure / whole area', () => { pain.structure = undefined; intensity(); }], ['Back', () => bodyMap()]]);
  stage.querySelector('.actions button').disabled = !pain.structure;
  tapable('[data-structure]', 'data-structure', id => { pain.structure = id; detail(); stage.querySelector('[data-structure="' + id + '"]')?.focus(); });
}

function faceSvg(level) {
  const hue = 130 - level * 13, curve = 14 - level * 2.4; // smile -> frown
  return '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="hsl(' + hue + ' 70% 72%)" stroke="hsl(' + hue + ' 50% 35%)" stroke-width="2"/>' +
    '<circle cx="21" cy="24" r="3.5" fill="#1d2b27"/><circle cx="39" cy="24" r="3.5" fill="#1d2b27"/>' +
    '<path d="M17 ' + (40 - curve / 3) + ' Q30 ' + (40 + curve) + ' 43 ' + (40 - curve / 3) + '" fill="none" stroke="#1d2b27" stroke-width="3" stroke-linecap="round"/></svg>';
}
function intensity() {
  const send = () => {
    addEntry({ type: 'pain', region: pain.region, structure: pain.structure, level: pain.level, via: pain.via });
    const sent = pain; pain = { view: sent.view };
    render('Sent to the doctor ✓', '<p class="picked">' + entryText({ type: 'pain', ...sent }, prefs.lang) + '</p>',
      [['Another pain', () => bodyMap()], ['Back to diagnosis', diagnosis]]);
  };
  intensity.send = send;
  render('How much does it hurt?',
    '<div class="views"><button class="quiet small" aria-pressed="true">😀 Faces</button><button class="quiet small" id="goThermo" aria-pressed="false">🌡️ 1 – 10</button></div>' +
    '<div class="faces">' + [0, 2, 4, 6, 8, 10].map(l =>
      '<button class="face' + (pain.level === l ? ' selected' : '') + '" data-level="' + l + '" aria-label="Pain ' + l + ' out of 10">' + faceSvg(l) + '<span>' + l + '</span></button>').join('') + '</div>',
    [['Send to doctor', send], ['Skip', () => { pain.level = undefined; stage.querySelector('.actions button').click(); }], ['Back', () => hasDetail(pain.region) ? detail() : bodyMap()]]);
  stage.querySelector('.actions button').disabled = pain.level == null;
  for (const b of stage.querySelectorAll('[data-level]')) b.onclick = () => { pain.level = Number(b.dataset.level); pain.via = 'faces'; intensity(); };
  $('goThermo').onclick = () => scalePicker({ title: 'How much does it hurt? (1 – 10)', min: 1, max: 10, value: pain.level || 5, kind: 'pain',
    onDone: (v, via) => { pain.level = v; pain.via = via; send(); }, onBack: intensity });
}

// ---- Camera + hand tracking ----------------------------------------------------
let stream, mode = 'user', generation = 0, modelPromise, frames = [], purpose = null;
const BUFFER_MS = 4500;

function stopCamera() {
  generation++;
  purpose = null;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  video.srcObject = null;
  capture.hidden = true;
  $('detected').hidden = true;
  frames = [];
  $('preview').classList.remove('compact');
}
async function loadModel() {
  const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
  const { FilesetResolver, HandLandmarker } = await import(cdn + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(cdn + '/wasm');
  return HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' },
    runningMode: 'VIDEO', numHands: 2
  });
}
async function startCamera(nextPurpose, nextMode = mode) {
  stopCamera();
  const token = generation;
  purpose = nextPurpose;
  capture.hidden = false;
  $('flip').disabled = true;
  $('cameraStatus').textContent = 'Opening camera…';
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: nextMode }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    if (token !== generation) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s;
    video.srcObject = s;
    await video.play();
    mode = nextMode;
    $('preview').classList.toggle('mirror', mode === 'user');
    $('flip').textContent = mode === 'user' ? 'Use rear camera' : 'Use front camera';
    $('flip').disabled = false;
    $('flip').onclick = () => { const p = purpose; startCamera(p, mode === 'user' ? 'environment' : 'user').then(() => { if (p === 'teach') teach(); if (p === 'video') videos(); }); };
  } catch {
    if (token !== generation) return;
    $('cameraStatus').textContent = location.protocol === 'https:' || location.hostname === 'localhost'
      ? 'Camera unavailable. Allow camera access in the browser settings, or use the body map.'
      : 'Camera needs HTTPS on phones. Open the app through the https:// address.';
    return;
  }
  $('cameraStatus').textContent = 'Loading hand tracking…';
  try {
    modelPromise ??= loadModel().catch(e => { modelPromise = undefined; throw e; });
    const model = await modelPromise;
    if (token !== generation) return;
    $('cameraStatus').textContent = 'No hands in view';
    track(model, token);
  } catch {
    if (token === generation) $('cameraStatus').textContent = 'Hand tracking could not load (internet needed the first time). Try again or use the body map.';
  }
}

const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function draw(hands) {
  const w = video.videoWidth, h = video.videoHeight;
  if (overlay.width !== w) { overlay.width = w; overlay.height = h; }
  const ctx = overlay.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#7ee0b8';
  ctx.fillStyle = '#ffd166';
  for (const hand of hands) {
    for (const [a, b] of BONES) {
      ctx.beginPath(); ctx.moveTo(hand[a].x * w, hand[a].y * h); ctx.lineTo(hand[b].x * w, hand[b].y * h); ctx.stroke();
    }
    for (const p of hand) { ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 4, 0, 7); ctx.fill(); }
  }
}

let onFrame = null; // per-purpose hook, called after each tracked frame
function track(model, token) {
  let last = -1;
  const loop = () => {
    if (token !== generation) return;
    if (video.readyState >= 2 && video.currentTime !== last) {
      last = video.currentTime;
      const time = performance.now();
      const hands = model.detectForVideo(video, time).landmarks;
      frames.push({ time, hands });
      while (frames.length && time - frames[0].time > BUFFER_MS) frames.shift();
      draw(hands);
      if (purpose === 'live') processLiveFrame(time, hands);
      else onFrame?.(time, hands);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const aspect = () => (video.videoHeight / video.videoWidth) || 0.75;

// ---- Live sign recognition -----------------------------------------------------
let session = [];
let liveLastEval, liveCandidate, liveStreak, liveCooldown;
function live() {
  session = [];
  liveLastEval = 0;
  liveCandidate = null;
  liveStreak = 0;
  liveCooldown = 0;
  render('Sign to the doctor', '<div class="agreed-row" aria-label="Signs that always work"><span>👍<small>Yes</small></span><span>👎<small>No</small></span><span>🤕<small>Pain</small></span><span>✋<small>My signs</small></span></div>' +
    '<p class="note">Sign one word at a time. Each recognised sign is sent to the doctor.</p><div class="chips" id="chips"></div>',
    [['Done', diagnosis], ['Use the body map', () => bodyMap()]]);
  startCamera('live');
}
function processLiveFrame(time, hands) {
  if (time - liveLastEval < 200) return;
  liveLastEval = time;
  const handText = hands.length ? 'Hand detected. Hold the sign in view.' : 'No hands in view';
  $('cameraStatus').textContent = handText;
  const recent = frames.filter(f => time - f.time <= 4200);
  const heuristic = recent.length >= 12 ? recognize(recent.map(f => f.hands), aspect()) : null;
  const result = learned.classify(learned.sample(frames, aspect()), prefs.sensitivity);
  const label = heuristic || (Object.hasOwn(CONCEPTS, result?.label) ? result.label : null);
  liveStreak = label && label === liveCandidate ? liveStreak + 1 : 1;
  liveCandidate = label;
  const nearest = result && Object.hasOwn(CONCEPTS, result.nearest) ? CONCEPTS[result.nearest] : null;
  const hint = nearest ? ' · closest: ' + nearest[prefs.uiLang] + ' (' + result.distance.toFixed(2) + ')' : '';
  if (hint) $('cameraStatus').textContent = handText + hint;
  if (!label || time < liveCooldown) return;
  if (heuristic || liveStreak >= 3) { // ~0.6 s of agreement for learned signs
    liveCooldown = time + 2500;
    frames = [];
    liveCandidate = null;
    sendSign(label);
  }
}
function sendSign(concept) {
  const c = CONCEPTS[concept];
  addEntry({ type: 'sign', concept });
  session.push(concept);
  const box = $('detected');
  box.innerHTML = '<span class="big" aria-hidden="true">' + c.icon + '</span><span></span>';
  box.lastChild.textContent = c[prefs.uiLang] + ' → sent'; // the patient sees their own UI language
  box.hidden = false;
  clearTimeout(sendSign.timer);
  sendSign.timer = setTimeout(() => { box.hidden = true; }, 2200);
  const chips = $('chips');
  if (chips) chips.innerHTML = session.map(k => '<span class="chip">' + CONCEPTS[k].icon + ' ' + CONCEPTS[k][prefs.uiLang] + '</span>').join('');
}

// ---- Teach mode: record samples of each sign -------------------------------------
function teach() {
  if (purpose !== 'teach') startCamera('teach');
  onFrame = null;
  const counts = learned.counts();
  const options = Object.entries(CONCEPTS)
    .map(([k, c]) => '<option value="' + k + '">' + c.icon + ' ' + c[prefs.lang] + ' (' + (counts[k] || 0) + ')</option>').join('');
  render('Teach signs',
    '<p class="note">Pick a word, press Record, then sign it during the 1.5-second capture. Record each sign 5 or more times, with different people and positions. Built-in agreed signs work without recording: 👍 Yes (thumb up), 👎 No (thumb down), 🤕 Pain (index fingers toward each other, twice).</p>' +
    '<div class="row"><label>Word <select id="concept">' + options + '</select></label></div>' +
    '<div class="row"><label>Sensitivity <input type="range" id="sens" min="1" max="5" step="1" value="' + prefs.sensitivity + '"></label><span class="note">strict ↔ loose</span></div>' +
    '<ul class="teach-list">' + Object.entries(counts).map(([k, n]) =>
      '<li><span>' + CONCEPTS[k].icon + ' ' + CONCEPTS[k][prefs.lang] + '</span><span class="note">' + n + ' samples</span><button class="quiet small" data-del="' + k + '">Delete</button></li>').join('') + '</ul>' +
    '<div class="actions">' + (user?.role === 'doctor' ? '<button class="small" id="toDb">☁️ Save to the database (all devices)</button>' : '') + '<button class="quiet small" id="export">Export signs</button><button class="quiet small" id="importBtn">Import signs</button><input type="file" id="import" accept=".json,application/json" hidden></div>',
    [['● Record', record], ['Test live', live], ['Home', home]]);
  if (teach.last) $('concept').value = teach.last;
  $('concept').onchange = e => { teach.last = e.target.value; };
  $('sens').oninput = e => { prefs.sensitivity = Number(e.target.value); savePrefs(); };
  for (const b of stage.querySelectorAll('[data-del]')) b.onclick = () => { if (confirm('Delete all samples of ' + CONCEPTS[b.dataset.del][prefs.lang] + '?')) { learned.removeLabel(b.dataset.del); teach(); } };
  if ($('toDb')) $('toDb').onclick = async () => {
    try { await api('signs/team', { method: 'PUT', data: { signs: learned.localTemplates() } }); await loadSignCatalogue(); $('cameraStatus').textContent = '☁️ Saved: every device now uses these signs.'; }
    catch (e) { $('cameraStatus').textContent = e.message; }
  };
  $('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([learned.exportJson()], { type: 'application/json' }));
    a.download = 'murafiqi-signs.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $('importBtn').onclick = () => $('import').click();
  $('import').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try { const n = learned.importJson(await file.text()); $('cameraStatus').textContent = 'Imported ' + n + ' samples.'; teach(); }
    catch (err) { $('cameraStatus').textContent = 'Import failed: ' + err.message; }
  };
}
async function record() {
  const concept = $('concept').value;
  teach.last = concept;
  const btn = stage.querySelector('.actions:last-child button');
  btn.disabled = true;
  for (const n of [3, 2, 1]) { $('cameraStatus').textContent = 'Get ready… ' + n; await new Promise(r => setTimeout(r, 700)); }
  $('cameraStatus').textContent = '● Recording — sign now';
  const start = performance.now();
  await new Promise(r => setTimeout(r, learned.WINDOW_MS + 100));
  const clip = frames.filter(f => f.time >= start);
  const seq = learned.sample(clip, aspect());
  if (!seq) {
    $('cameraStatus').textContent = 'Hands were not visible enough. Try again with better light.';
    btn.disabled = false;
    return;
  }
  learned.addTemplate(concept, seq, learned.sample(clip, aspect(), true));
  teach();
  $('cameraStatus').textContent = 'Saved a sample of ' + CONCEPTS[concept][prefs.lang] + '. ' + learned.counts()[concept] + ' so far.';
}

// ---- Doctor -> patient: TV-news style interpreter screen ---------------------
const clipIcon = id => PHRASES.find(p => p.id === id)?.icon || CONCEPTS[id]?.icon || '💬';
const clipName = (id, lang = 'en') => PHRASES.find(p => p.id === id)?.[lang] || CONCEPTS[id]?.[lang] || id;

async function renderBank() {
  const recorded = await clips.recordedIds();
  for (const [box, kind] of [[$('qBank'), 'question'], [$('iBank'), 'instruction']]) {
    box.replaceChildren();
    for (const p of PHRASES.filter(p => p.kind === kind)) {
      const b = document.createElement('button');
      const has = recorded.has(p.id);
      b.innerHTML = '<span class="big" aria-hidden="true">' + p.icon + '</span><span></span><i class="rec' + (has ? ' on' : '') + '" title="' + (has ? 'Sign video recorded' : 'No sign video yet') + '"></i>';
      b.children[1].textContent = p[prefs.lang];
      if (prefs.lang === 'ar') b.dir = 'rtl';
      b.onclick = () => sendToPatient({ phrase: p.id, kind });
      box.append(b);
    }
  }
}
function sendToPatient(msg) {
  const entry = { type: 'doctor', ...msg };
  addEntry(entry, true);
  showTab(false);
  tv(entry);
}

let tvToken = 0;
function tv(entry) {
  stopCamera();
  const token = ++tvToken;
  const phrase = entry.phrase && PHRASES.find(p => p.id === entry.phrase);
  const seq = phrase ? [phrase.id] : entry.gloss;
  const kind = entry.kind || 'instruction';
  const answers = ANSWERS[kind];
  render('',
    '<div class="tv" role="region" aria-label="Message from the doctor">' +
      '<div class="tv-stage"><div class="tv-main"><span class="tv-icon" id="tvIcon">' + (seq.length ? clipIcon(seq[0]) : '💬') + '</span></div>' +
      '<div class="tv-signer"><video id="tvVideo" muted playsinline hidden></video>' + dollSvg() +
        '<b class="tv-tag" id="tvTag">AVATAR</b></div></div>' +
      '<div class="tv-caption"' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '><span class="live">DOCTOR</span><span id="tvText"></span></div>' +
    '</div>' +
    '<div class="answers">' + answers.map(a => '<button data-answer="' + a.id + '"><span class="big" aria-hidden="true">' + a.icon + '</span>' + a[prefs.lang] + '</button>').join('') +
      (phrase?.action === 'bodymap' ? '<button data-answer="bodymap" class="quiet"><span class="big" aria-hidden="true">🧍</span>Show on body</button>' : '') + '</div>',
    [['↻ Replay', () => tv(entry)], ['Home', home]]);
  $('tvText').textContent = phrase ? phrase[prefs.lang] : entry.text;
  for (const b of stage.querySelectorAll('[data-answer]')) b.onclick = () => {
    tvToken++;
    if (b.dataset.answer === 'bodymap') { bodyMap(); return; }
    entry.answer = b.dataset.answer;
    entry.kind = kind;
    renderLog();
    if (prefs.autoSpeak) speak(entryText(entry, prefs.lang));
    const a = answers.find(x => x.id === entry.answer);
    render('Sent to the doctor ✓', '<p class="picked">' + a.icon + ' ' + a[prefs.lang] + '</p>', [['Home', home]]);
  };
  playSequence(seq.length ? seq : ['talk'], token, kind === 'question');
}

// Plays each part of the message in turn, looping, like a news interpreter:
// a recorded signer video when there is one, otherwise the animated doll.
async function playSequence(seq, token, question) {
  const video = $('tvVideo'), doll = stage.querySelector('.doll');
  const parts = [];
  for (const id of seq) parts.push([id, await clips.clipUrl(id)]);
  const alive = () => token === tvToken;
  while (alive()) {
    for (const [id, url] of parts) {
      if (!alive()) return;
      $('tvIcon').textContent = id === 'talk' ? '💬' : clipIcon(id);
      let played = false;
      if (url) {
        video.hidden = false; doll.style.display = 'none'; $('tvTag').textContent = 'LANGUE DES SIGNES';
        video.src = url;
        try { await video.play(); played = true; await new Promise(r => { video.onended = r; video.onerror = r; }); } catch {}
      }
      if (!played) {
        video.hidden = true; doll.style.display = ''; $('tvTag').textContent = 'AVATAR';
        await perform(doll, id, { question, alive });
      }
    }
    await new Promise(r => setTimeout(r, 500));
  }
}

// ---- Team screen: record the sign videos ----------------------------------------
async function videos() {
  if (purpose !== 'video') await startCamera('video');
  onFrame = null;
  const recorded = await clips.recordedIds();
  const ids = [...PHRASES.map(p => p.id), ...Object.keys(CONCEPTS)];
  render('Sign videos',
    '<p class="note">A signer records each message once. The patient sees it in the corner of the screen, like a TV news interpreter. ' +
    'Clips stay on this phone; use ⬇ to save a file and copy it into the project videos/ folder to share it with every phone.</p>' +
    '<div class="row"><label>Length <select id="clipLen"><option value="3000">3 s</option><option value="5000" selected>5 s</option><option value="8000">8 s</option></select></label></div>' +
    '<video id="clipPreview" class="clip-preview" controls playsinline hidden></video>' +
    '<ul class="clip-list">' + ids.map(id => '<li><span class="big" aria-hidden="true">' + clipIcon(id) + '</span><span class="name"></span>' +
      (recorded.has(id) ? '<button class="quiet small" data-play="' + id + '" aria-label="Play">▶</button><button class="quiet small" data-save="' + id + '" aria-label="Save file">⬇</button><button class="quiet small" data-del="' + id + '" aria-label="Delete">🗑</button>' : '') +
      '<button class="small" data-rec="' + id + '">● ' + (recorded.has(id) ? 'Redo' : 'Record') + '</button></li>').join('') + '</ul>',
    [['Home', home]]);
  stage.querySelectorAll('.clip-list .name').forEach((n, i) => { n.textContent = clipName(ids[i]); });
  if (videos.len) $('clipLen').value = videos.len;
  $('clipLen').onchange = e => { videos.len = e.target.value; };
  const preview = $('clipPreview');
  for (const b of stage.querySelectorAll('[data-play]')) b.onclick = async () => {
    preview.hidden = false;
    preview.src = await clips.clipUrl(b.dataset.play);
    preview.play();
    preview.scrollIntoView({ block: 'center' });
  };
  for (const b of stage.querySelectorAll('[data-del]')) b.onclick = async () => {
    if (confirm('Delete this video?')) { await clips.deleteClip(b.dataset.del); videos(); renderBank(); }
  };
  for (const b of stage.querySelectorAll('[data-save]')) b.onclick = async () => {
    const url = await clips.clipUrl(b.dataset.save), blob = await (await fetch(url)).blob();
    const a = document.createElement('a');
    a.href = url;
    a.download = b.dataset.save + '.' + clips.extensionOf(blob);
    a.click();
  };
  for (const b of stage.querySelectorAll('[data-rec]')) b.onclick = async () => {
    if (!stream) { $('cameraStatus').textContent = 'Camera is not available.'; return; }
    stage.querySelectorAll('button').forEach(x => { x.disabled = true; });
    for (const n of [3, 2, 1]) { $('cameraStatus').textContent = 'Get ready… ' + n; await new Promise(r => setTimeout(r, 800)); }
    $('cameraStatus').textContent = '● Recording: ' + clipName(b.dataset.rec);
    const blob = await clips.record(stream, Number($('clipLen').value));
    await clips.saveClip(b.dataset.rec, blob);
    await videos();
    renderBank();
    $('cameraStatus').textContent = 'Saved. Press ▶ to check it.';
  };
}

// ---- Ordonnance: doctor builds it, patient watches the doll demo ----------------
const rxDraft = { name: '', form: 'swallow', dose: '1', times: ['morning', 'night'], food: 'after', days: 5 };
let rxMeds = [];
const chip = (group, value, label, on) => `<button type="button" class="pick" data-group="${group}" data-value="${value}" aria-pressed="${on}">${label}</button>`;
function renderRxForm() {
  const L = prefs.lang;
  $('rxForm').innerHTML = Object.entries(FORMS).map(([id, f]) => chip('form', id, f.icon + ' ' + f[L], rxDraft.form === id)).join('');
  $('rxDose').innerHTML = DOSES.map(d => chip('dose', d, d + ' ' + FORMS[rxDraft.form].unit[L], rxDraft.dose === d)).join('');
  $('rxTimes').innerHTML = Object.entries(TIMES).map(([id, t]) => chip('times', id, t.icon + ' ' + t.short[L], rxDraft.times.includes(id))).join('');
  $('rxFood').innerHTML = Object.entries(FOOD).map(([id, f]) => chip('food', id, id === 'any' ? { en: 'Any time', fr: 'Peu importe', ar: 'أي وقت' }[L] : f[L], rxDraft.food === id)).join('');
  $('rxDays').innerHTML = DAYS.map(d => chip('days', d, d ? d + ' ' + { en: 'days', fr: 'jours', ar: 'أيام' }[L] : '♾️ ' + { en: 'Ongoing', fr: 'Continu', ar: 'مستمر' }[L], rxDraft.days === d)).join('');
  for (const b of $('rxSection').querySelectorAll('.pick')) b.onclick = () => {
    const { group, value } = b.dataset;
    if (group === 'times') rxDraft.times = rxDraft.times.includes(value) ? rxDraft.times.filter(t => t !== value) : [...rxDraft.times, value].sort((a, c) => Object.keys(TIMES).indexOf(a) - Object.keys(TIMES).indexOf(c));
    else rxDraft[group] = group === 'days' ? Number(value) : value;
    renderRxForm();
  };
  $('rxAdd').disabled = !rxDraft.times.length;
  $('rxList').innerHTML = rxMeds.map((m, i) => `<li><span class="text"${L === 'ar' ? ' dir="rtl"' : ''}></span><button class="quiet small" data-del-med="${i}" aria-label="Remove">✕</button></li>`).join('');
  $('rxList').querySelectorAll('.text').forEach((n, i) => { n.textContent = (i + 1) + '. ' + medText(rxMeds[i], L); });
  for (const b of $('rxList').querySelectorAll('[data-del-med]')) b.onclick = () => { rxMeds.splice(Number(b.dataset.delMed), 1); renderRxForm(); };
  $('rxSend').disabled = !rxMeds.length && !rxDraft.times.length;
}
function addDraft() {
  if (!rxDraft.times.length) return;
  rxMeds.push({ ...rxDraft, name: $('rxName').value.trim(), times: [...rxDraft.times] });
  $('rxName').value = '';
  renderRxForm();
}
function sendRx() {
  if (!rxMeds.length) addDraft();
  if (!rxMeds.length) return;
  const entry = { type: 'rx', meds: rxMeds.map(m => ({ ...m })), kind: 'instruction' };
  rxMeds = [];
  renderRxForm();
  addEntry(entry, true);
  showTab(false);
  rxPlayer(entry);
}

function rxPlayer(entry) {
  stopCamera();
  const token = ++tvToken;
  const steps = demoSteps(entry.meds, prefs.lang);
  render('',
    '<div class="rx-player"><div class="tour-bars">' + steps.map(() => '<i><b></b></i>').join('') + '</div>' +
      '<div class="rx-title" id="rxTitle"></div>' +
      '<div class="rx-stage"><div class="rx-panel" id="rxPanel"></div><div class="rx-doll">' + dollSvg() + '</div></div>' +
      '<div class="tv-caption"' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '><span class="live">' + rxTitle[prefs.lang].toUpperCase() + '</span><span id="rxCap"></span></div></div>' +
    '<div class="tour-controls"><button class="quiet small" id="rxPrev" aria-label="Previous step">⏮</button><button class="quiet small" id="rxAgain" aria-label="Repeat this step">↻</button><button class="quiet small" id="rxNext" aria-label="Next step">⏭</button></div>' +
    '<div class="answers">' + ANSWERS.instruction.map(a => '<button data-answer="' + a.id + '"><span class="big" aria-hidden="true">' + a.icon + '</span>' + a[prefs.lang] + '</button>').join('') + '</div>',
    [['↻ Watch again', () => rxPlayer(entry)], ['Home', home]]);
  const doll = stage.querySelector('.doll'), bars = [...stage.querySelectorAll('.tour-bars b')];
  let i = 0, run = 0;
  const alive = r => () => token === tvToken && r === run;
  const play = async n => {
    i = (n + steps.length) % steps.length;
    const r = ++run, s = steps[i];
    bars.forEach((b, k) => { b.style.width = k < i ? '100%' : k === i ? '50%' : '0%'; });
    $('rxTitle').textContent = s.title;
    $('rxPanel').innerHTML = panelHtml(s);
    $('rxCap').textContent = s.caption;
    for (const g of s.gestures) { if (!alive(r)()) return; await perform(doll, g, { alive: alive(r), ms: 2600 }); }
    if (!alive(r)()) return;
    bars[i].style.width = '100%';
    await new Promise(res => setTimeout(res, 700));
    if (alive(r)()) { if (i < steps.length - 1) play(i + 1); else $('rxCap').textContent = s.caption + '  ✓'; }
  };
  $('rxPrev').onclick = () => play(i - 1);
  $('rxNext').onclick = () => play(i + 1);
  $('rxAgain').onclick = () => play(i);
  for (const b of stage.querySelectorAll('[data-answer]')) b.onclick = () => {
    tvToken++;
    if (b.dataset.answer === 'ok') { teachBack(entry); return; }
    entry.answer = b.dataset.answer;
    renderLog();
    if (prefs.autoSpeak) speak(entryText(entry, prefs.lang));
    const a = ANSWERS.instruction.find(x => x.id === entry.answer);
    render('Sent to the doctor ✓', '<p class="picked">' + a.icon + ' ' + a[prefs.lang] + '</p>', [['Watch the treatment again', () => rxPlayer(entry)], ['Home', home]]);
  };
  play(0);
}

// ---- Helpers ----------------------------------------------------------------------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = iso => new Date(iso).toLocaleString([], { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Offline outbox: saves that failed for lack of network are retried later.
const outbox = {
  key: 'signbridge.outbox',
  list() { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch { return []; } },
  push(item) { try { localStorage.setItem(this.key, JSON.stringify([...this.list(), item])); } catch {} updateNet(); },
  async flush() {
    const items = this.list();
    if (!items.length || !navigator.onLine) return;
    const left = [];
    for (const it of items) { try { await api(it.path, { method: it.method, data: it.data }); } catch (e) { if (!e.status || e.status >= 500) left.push(it); } }
    try { localStorage.setItem(this.key, JSON.stringify(left)); } catch {}
    updateNet();
  }
};
function updateNet() {
  const n = outbox.list().length;
  $('net').hidden = navigator.onLine && !n;
  $('net').textContent = navigator.onLine ? `⏳ ${n} waiting to sync` : '📴 Offline' + (n ? ` · ${n} waiting to sync` : '');
}
window.addEventListener('online', () => outbox.flush());
window.addEventListener('offline', updateNet);

// ---- Patient: my signs (home signs) -------------------------------------------------
const MY_SIGNS = ['yes', 'no', 'pain', 'head', 'stomach', 'chest', 'fever', 'cough', 'dizzy', 'nausea', 'medicine'];
// The doll's demonstration of the common, easy-to-understand sign for each word.
const SIGN_DEMO = { yes: 'sign-yes', no: 'sign-no', pain: 'pain', head: 'head', stomach: 'stomach', chest: 'chest',
  fever: 'fever', cough: 'cough', dizzy: 'dizzy', nausea: 'nausea', medicine: 'medicine' };
async function mySigns(selected = mySigns.sel || 'yes') {
  mySigns.sel = selected;
  if (purpose !== 'mysigns') await startCamera('mysigns');
  let recording = false;
  let lastPreview = 0;
  const mine = user.signs || [];
  onFrame = (time, hands) => {
    if (purpose !== 'mysigns' || recording || time - lastPreview < 200) return;
    lastPreview = time;
    const match = hands.length && learned.classify(learned.sample(frames, aspect()), prefs.sensitivity, true);
    const recent = frames.filter(f => time - f.time <= 4200);
    const builtIn = hands.length && recent.length >= 12
      ? recognize(recent.map(f => f.hands), aspect()) : null;
    const label = match?.label || builtIn;
    const status = $('cameraStatus');
    if (label && Object.hasOwn(CONCEPTS, label)) {
      status.textContent = '✓ ' + CONCEPTS[label][prefs.uiLang];
    } else {
      status.textContent = hands.length ? 'Hand detected. Hold the sign in view.' : 'No hands in view';
    }
  };
  const count = id => mine.filter(t => t.label === id && !t.mirror).length;
  const dots = n => '<span class="dots" aria-label="' + n + ' of 3 recorded">' + [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  render('My signs ✋',
    // Instructions as pictures: watch the sign → do it your way → record 3 times
    '<div class="howto" aria-label="Watch the avatar, sign your way, record 3 times"><span>👀</span><b>→</b><span>🤟</span><b>→</b><span>📷 ×3</span></div>' +
    '<div class="sign-demo"><div class="ask-doll">' + dollSvg() + '</div><div class="sign-demo-text"><span class="huge" aria-hidden="true">' + CONCEPTS[selected].icon + '</span>' +
      '<b>' + esc(CONCEPTS[selected][prefs.lang]) + '</b>' + (BUILT_IN.includes(selected) ? '<small class="agreed">✓ Agreed sign: works without recording</small>' : '<small>Sign it your way, or like the avatar</small>') +
      '<button class="small" data-sign="' + selected + '">● Record ' + dots(count(selected)) + '</button></div></div>' +
    '<ul class="sign-grid">' + MY_SIGNS.map(id => '<li><button class="sign-tile' + (id === selected ? ' on' : '') + '" data-pick="' + id + '" aria-label="' + CONCEPTS[id][prefs.lang] + '">' +
      '<span class="big" aria-hidden="true">' + CONCEPTS[id].icon + '</span>' + (BUILT_IN.includes(id) ? '<i class="badge-ok" title="Agreed sign">✓</i>' : '') + dots(count(id)) + '</button>' +
      (count(id) ? '<button class="quiet tiny" data-clear="' + id + '" aria-label="Delete my ' + CONCEPTS[id][prefs.lang] + ' sign">🗑</button>' : '') + '</li>').join('') + '</ul>',
    [['Done', home]]);
  const token = ++tvToken, doll = stage.querySelector('.doll');
  (async () => { while (token === tvToken && doll.isConnected) await perform(doll, SIGN_DEMO[selected], { alive: () => token === tvToken }); })();
  const save = async list => {
    user.signs = list;
    learned.setPersonal(list);
    try { user = (await api('me/signs', { method: 'PUT', data: { signs: list } })).user; }
    catch { outbox.push({ path: 'me/signs', method: 'PUT', data: { signs: list } }); }
  };
  for (const b of stage.querySelectorAll('[data-pick]')) b.onclick = () => mySigns(b.dataset.pick);
  for (const b of stage.querySelectorAll('[data-clear]')) b.onclick = async () => { await save(mine.filter(t => t.label !== b.dataset.clear)); mySigns(); };
  for (const b of stage.querySelectorAll('[data-sign]')) b.onclick = async () => {
    recording = true;
    stage.querySelectorAll('button').forEach(x => { x.disabled = true; });
    for (const n of [3, 2, 1]) { $('cameraStatus').textContent = 'Get ready… ' + n; await new Promise(r => setTimeout(r, 700)); }
    $('cameraStatus').textContent = '● ' + CONCEPTS[b.dataset.sign].icon + ' now';
    const start = performance.now();
    await new Promise(r => setTimeout(r, learned.WINDOW_MS + 100));
    const clip = frames.filter(f => f.time >= start);
    const seq = learned.sample(clip, aspect());
    if (!seq) { recording = false; $('cameraStatus').textContent = '✋❓ Hands not visible enough. Try again with more light.'; stage.querySelectorAll('button').forEach(x => { x.disabled = false; }); return; }
    const round = s => s.map(f => f.map(h => h && { shape: h.shape.map(v => Math.round(v * 100) / 100), pos: h.pos.map(v => Math.round(v * 100) / 100) }));
    const mirror = learned.sample(clip, aspect(), true);
    await save([...mine, { label: b.dataset.sign, seq: round(seq) }, ...(mirror ? [{ label: b.dataset.sign, seq: round(mirror), mirror: true }] : [])]);
    await mySigns(b.dataset.sign);
    $('cameraStatus').textContent = 'Saved ✓';
  };
}

// ---- Scale 1-10 (pain) / 0-100 (age): drag the gauge, or raise / lower your hand ------------
// opts: { title, min, max, value, kind: 'pain' | 'age', onDone(value, via), onBack }
function scalePicker(opts) {
  const { min, max, kind } = opts;
  let value = opts.value ?? Math.round((min + max) / 2), via = 'tap';
  const face = v => kind === 'pain' ? ['🙂', '🙂', '😐', '😐', '😕', '😣', '😣', '😖', '😫', '😭', '😭'][Math.round(v)] : (v <= 12 ? '🧒' : v <= 17 ? '🎒' : v <= 39 ? '🧑' : v <= 64 ? '🧔' : '🧓');
  render(opts.title,
    '<div class="gauge-wrap"><div class="gauge ' + kind + '" id="gauge" role="slider" tabindex="0" aria-valuemin="' + min + '" aria-valuemax="' + max + '">' +
      '<div class="gauge-tube"><div class="gauge-fill" id="gFill"></div></div>' + (kind === 'pain' ? '<div class="gauge-bulb" id="gBulb"></div>' : '') +
      '<div class="gauge-ticks">' + Array.from({ length: kind === 'pain' ? 10 : 11 }, (_, i) => '<span>' + (kind === 'pain' ? 10 - i : 100 - i * 10) + '</span>').join('') + '</div></div>' +
    '<div class="gauge-read"><span class="huge" id="gFace"></span><b id="gVal"></b><small>' + (kind === 'pain' ? '/ 10' : 'years') + '</small>' +
      '<p class="note" id="gHint">☝️ Drag up / down<br>or ✋ use your hand</p></div></div>',
    [['✓ Confirm', () => { stopCamera(); opts.onDone(value, via); }], ['✋ Use my hand', () => handMode()], ['Back', () => { stopCamera(); opts.onBack(); }]]);
  const gauge = $('gauge'), tube = gauge.querySelector('.gauge-tube');
  const show = v => {
    value = Math.max(min, Math.min(max, Math.round(v)));
    const pct = (value - min) / (max - min) * 100;
    $('gFill').style.height = pct + '%';
    $('gFill').style.background = kind === 'pain' ? 'hsl(' + (120 - pct * 1.2) + ' 75% 50%)' : 'var(--primary)';
    if ($('gBulb')) $('gBulb').style.background = $('gFill').style.background;
    $('gVal').textContent = value;
    $('gFace').textContent = face(value);
    gauge.setAttribute('aria-valuenow', value);
  };
  const fromY = clientY => { const r = tube.getBoundingClientRect(); return min + (1 - (clientY - r.top) / r.height) * (max - min); };
  let dragging = false;
  gauge.onpointerdown = e => { dragging = true; gauge.setPointerCapture(e.pointerId); via = 'tap'; show(fromY(e.clientY)); };
  gauge.onpointermove = e => { if (dragging) show(fromY(e.clientY)); };
  gauge.onpointerup = () => { dragging = false; };
  gauge.onkeydown = e => { if (e.key === 'ArrowUp') show(value + 1); if (e.key === 'ArrowDown') show(value - 1); };
  // Hand mode: the height of the raised index finger sets the value; hold still 2 s to confirm.
  const handMode = () => {
    via = 'hand';
    $('gHint').innerHTML = '✋ ⬆️ ⬇️<br>Hold still to confirm';
    startCamera('scale');
    $('preview').classList.add('compact');
    let smooth = null, steadySince = 0, last = null;
    onFrame = (time, hands) => {
      if (purpose !== 'scale' || !hands.length) { steadySince = 0; return; }
      const y = hands[0][8].y;                                  // index fingertip, 0 = top of the image
      const target = min + (1 - Math.min(1, Math.max(0, (y - 0.15) / 0.7))) * (max - min);
      smooth = smooth == null ? target : smooth * 0.7 + target * 0.3;
      show(smooth);
      if (value !== last) { last = value; steadySince = time; }
      const held = (time - steadySince) / 2000;
      $('gHint').innerHTML = '✋ ⬆️ ⬇️<br>' + (held > 0.15 ? '⏳ ' + Math.round(held * 100) + '%' : 'Hold still to confirm');
      if (held >= 1) { onFrame = null; stopCamera(); opts.onDone(value, 'hand'); }
    };
  };
  show(value);
}

// ---- Patient: my companion -----------------------------------------------------------
function companionSetup() {
  const c = user.companion || { name: '', relation: 'daughter', consent: false };
  render('My companion 👪',
    '<p class="note">A companion (family member, friend) can help you during the consultation. You decide. You can also choose to be alone with the doctor at any time.</p>' +
    '<label class="field" for="compName"><span>Companion\'s name (the companion can type it)</span><span class="input-wrap"><input id="compName" type="text" maxlength="60" aria-label="Companion name" value="' + esc(c.name) + '"></span></label>' +
    '<h3 class="sub">Who is it?</h3><div class="picks">' + Object.entries(RELATIONS).map(([id, r]) =>
      '<button type="button" class="pick" data-rel="' + id + '" aria-pressed="' + (c.relation === id) + '">' + r.icon + ' ' + r[prefs.lang] + '</button>').join('') + '</div>' +
    '<h3 class="sub">Do you agree that this person helps you?</h3><div class="answers"><button data-consent="yes" class="' + (c.consent ? '' : 'quiet') + '"><span class="big">✓</span>Yes, I agree</button>' +
      '<button data-consent="no" class="' + (c.consent ? 'quiet' : '') + '"><span class="big">✕</span>No</button></div>',
    [['Save', async () => {
      const companion = { name: $('compName').value.trim(), relation: c.relation, consent: c.consent };
      if (!companion.name) { $('compName').focus(); return; }
      try { user = (await api('me/companion', { method: 'PUT', data: { companion } })).user; } catch { user.companion = companion; outbox.push({ path: 'me/companion', method: 'PUT', data: { companion } }); }
      home();
    }], ['Remove companion', async () => {
      try { user = (await api('me/companion', { method: 'PUT', data: { companion: null } })).user; } catch { user.companion = null; }
      companionMode = null; responder = 'patient'; home();
    }], ['Back', home]]);
  for (const b of stage.querySelectorAll('[data-rel]')) b.onclick = () => { c.relation = b.dataset.rel; c.name = $('compName').value; companionSetup.draft = c; stage.querySelectorAll('[data-rel]').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  for (const b of stage.querySelectorAll('[data-consent]')) b.onclick = () => {
    c.consent = b.dataset.consent === 'yes';
    stage.querySelectorAll('[data-consent]').forEach(x => x.classList.toggle('quiet', x !== b));
  };
}

// ---- Patient: my medical file (timeline, share with a doctor, who saw it) --------------
function recordHtml(r, i) {
  const icons = [...new Set(r.entries.map(e => ({ pain: '📍', sign: '🤟', rx: '📝', doctor: '🩺', profile: '🗂️', companion: '👪' }[e.type] || '•')))].join(' ');
  return '<li class="rec"><button class="rec-head" data-rec="' + i + '"><span class="rec-date">' + fmtDate(r.date) + '</span><span>' + esc(r.doctor) + '</span><span class="rec-icons">' + icons + '</span></button>' +
    '<div class="rec-body" hidden><ul>' + r.entries.map((e, k) => '<li' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '>' + esc(entryText(e, prefs.lang)) +
      (e.type === 'rx' ? ' <button class="quiet small" data-replay="' + i + ':' + k + '">▶ Watch treatment</button>' : '') + '</li>').join('') + '</ul></div></li>';
}
function wireRecords(records) {
  for (const b of stage.querySelectorAll('[data-rec]')) b.onclick = () => { const body = b.nextElementSibling; body.hidden = !body.hidden; };
  for (const b of stage.querySelectorAll('[data-replay]')) b.onclick = () => { const [i, k] = b.dataset.replay.split(':').map(Number); rxPlayer({ ...records[i].entries[k], answer: undefined }); };
}
async function myFile() {
  try { user = (await api('me')).user; } catch {}
  const records = [...(user.records || [])].reverse();
  render('My medical file 📁',
    '<div class="share"><button id="shareBtn">🔓 Share my file with a doctor</button><div id="shareOut"></div></div>' +
    '<h3 class="sub">My consultations</h3>' + (records.length ? '<ol class="records">' + records.map(recordHtml).join('') + '</ol>' : '<p class="note">No consultation saved yet. A doctor adds them after you share your file.</p>') +
    '<h3 class="sub">Who opened my file</h3>' + ((user.accessLog || []).length ? '<ul class="access">' + [...user.accessLog].reverse().map(a => '<li>👁 ' + esc(a.doctor) + ' — ' + esc(a.what) + ' — ' + fmtDate(a.at) + '</li>').join('') + '</ul>' : '<p class="note">Nobody yet.</p>'),
    [['Home', home]]);
  wireRecords(records);
  $('shareBtn').onclick = async () => {
    try {
      const r = await api('me/share', { method: 'POST' });
      $('shareOut').innerHTML = '<div class="share-card"><div class="id-qr">' + await qrSvg('murafiqi:share:' + r.code) + '</div><div><small>Show this to the doctor</small><code class="big-code">' + r.code + '</code><small>Valid ' + r.expiresInMin + ' min · one use · the doctor can see your file for 24 h</small></div></div>';
    } catch (e) { $('shareOut').innerHTML = '<p class="form-error">' + esc(e.message) + '</p>'; }
  };
}

// ---- Doctor: open a patient's file, see history, save the consultation ----------------
let linked = null; // patient file opened by the doctor
// ---- Patient: choose or change the assigned doctor ------------------------------------
async function chooseDoctor() {
  let list = [];
  try { list = (await api('doctors')).doctors; } catch {}
  render('My doctor 🩺', '<p class="note">Your doctor follows your file and can open it without a code.</p>' +
    (list.length ? '<div class="doctor-list">' + list.map(d => '<button class="doctor-pick' + (user.doctor?.username === d.username ? ' on' : '') + '" data-doc="' + esc(d.username) + '"><span aria-hidden="true">🩺</span><span><b>Dr ' + esc(d.name) + '</b><small>' + esc(d.specialty) + ' · ' + d.patients + ' patient(s)</small></span></button>').join('') + '</div>'
      : '<p class="note">No doctor has an account yet.</p>'), [['Back', home]]);
  for (const b of stage.querySelectorAll('[data-doc]')) b.onclick = async () => {
    try { user = (await api('me/doctor', { method: 'PUT', data: { doctor: b.dataset.doc } })).user; home(); }
    catch (e) { alert(e.message); }
  };
}

// ---- Doctor: my assigned patients ---------------------------------------------------------
async function renderMyPatients() {
  const box = $('myPatients');
  if (!box) return;
  if (user?.role !== 'doctor') { box.closest('section').hidden = true; return; }
  box.closest('section').hidden = false;
  let list = [];
  try { list = (await api('doctor/patients')).patients; } catch { box.innerHTML = '<p class="note">📴 Offline</p>'; return; }
  box.innerHTML = list.length ? '<ul class="patient-list">' + list.map(p => '<li><button data-open="' + esc(p.username) + '"><span class="big" aria-hidden="true">' + (p.sex === 'female' ? '♀️' : p.sex === 'male' ? '♂️' : '👤') + '</span>' +
    '<span class="pl-text"><b>' + esc(p.name) + '</b><small>' + [p.age_group, p.blood_type && '🩸 ' + p.blood_type, p.consultations + ' consultation(s)', p.personal_signs ? '✋ ' + p.personal_signs : ''].filter(Boolean).join(' · ') + '</small></span></button></li>').join('') + '</ul>'
    : '<p class="note">No patient assigned yet. New patients are assigned automatically to the least busy doctor.</p>';
  for (const b of box.querySelectorAll('[data-open]')) b.onclick = async () => {
    try { setLinked((await api('patient/' + b.dataset.open)).patient); $('fileSection').scrollIntoView({ behavior: 'smooth' }); }
    catch (e) { alert(e.message); }
  };
}

function renderFile() {
  const box = $('fileBox');
  if (!box) return;
  if (!linked) {
    box.innerHTML = '<p class="note">Ask the patient to tap “Share my file” and show you the code or QR.</p>' +
      '<div class="free"><input id="fileCode" class="code-input" maxlength="24" placeholder="CODE" aria-label="Patient share code" autocapitalize="characters"><button id="fileOpen">Open</button><button class="quiet" id="fileScan" aria-label="Scan QR">📷</button></div>' +
      '<div id="fileScanBox"></div><p class="form-error" id="fileErr" hidden></p>';
    const open = async code => {
      try { setLinked((await api('patient/open', { method: 'POST', data: { code } })).patient); }
      catch (e) { $('fileErr').textContent = e.message; $('fileErr').hidden = false; }
    };
    $('fileOpen').onclick = () => open($('fileCode').value);
    $('fileScan').onclick = () => { const s = scanQr($('fileScanBox')); s.result.then(t => { $('fileScanBox').innerHTML = ''; open(t); }).catch(() => {}); };
    return;
  }
  const records = [...(linked.records || [])].reverse();
  const c = linked.companion;
  box.innerHTML = '<div class="file-head"><span class="big" aria-hidden="true">🗂️</span><div><b>' + esc(linked.name) + '</b><small>' +
    (c?.consent ? '👪 Companion: ' + esc(c.name) + ' (' + RELATIONS[c.relation]?.[prefs.lang] + ')' : 'No companion') + ' · ✋ ' + (linked.signs || []).filter(t => !t.mirror).length + ' personal signs</small></div>' +
    '<button class="quiet small" id="fileClose">Close file</button></div>' +
    (linked.profile ? '<p class="file-anam"' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '>' + esc(profileText(linked.profile, prefs.lang)) + '</p>' : '<p class="note">No anamnèse yet.</p>') +
    '<h3 class="sub">History (' + records.length + ')</h3>' + (records.length ? '<ol class="records">' + records.map(recordHtml).join('') + '</ol>' : '<p class="note">First consultation.</p>') +
    '<button class="wide-btn" id="fileSave">💾 Save this consultation to the file</button><p class="note" id="fileMsg"></p>';
  wireRecordsIn(box, records);
  $('fileClose').onclick = () => { linked = null; learned.setPersonal([]); renderFile(); renderAlerts(); };
  $('fileSave').onclick = async () => {
    const toSave = entries.map(e => ({ ...e }));
    if (!toSave.length) { $('fileMsg').textContent = 'Nothing to save yet.'; return; }
    const data = { entries: toSave, companion: companionMode === 'with' ? c : null };
    try { linked = (await api('patient/' + linked.username + '/records', { method: 'POST', data })).patient; $('fileMsg').textContent = '✓ Saved to the patient\'s file.'; }
    catch (e) {
      if (e.status) { $('fileMsg').textContent = e.message; return; }
      outbox.push({ path: 'patient/' + linked.username + '/records', method: 'POST', data });
      $('fileMsg').textContent = '📴 No connection: saved on this phone, will sync automatically.';
      return;
    }
    renderFile();
    renderMyPatients();
    $('fileMsg').textContent = '✓ Saved to the patient\'s file.';
  };
}
function wireRecordsIn(box, records) {
  for (const b of box.querySelectorAll('[data-rec]')) b.onclick = () => { const body = b.nextElementSibling; body.hidden = !body.hidden; };
  for (const b of box.querySelectorAll('[data-replay]')) b.onclick = () => { const [i, k] = b.dataset.replay.split(':').map(Number); showTab(false); rxPlayer({ ...records[i].entries[k], answer: undefined }); };
}
function setLinked(patient) {
  linked = patient;
  learned.setPersonal(patient.signs || []);
  profile = patient.profile ? structuredClone(patient.profile) : {};
  entries = entries.filter(e => e.type !== 'profile');
  if (isComplete(profile)) entries.unshift({ type: 'profile', profile: structuredClone(profile), time: new Date() });
  companionMode = null; responder = 'patient';
  renderLog();
  renderFile();
  home();
}

// ---- Red flags: alerts for the doctor (never a diagnosis) ------------------------------
function alertsList() {
  const A = [], L = prefs.lang, p = profile || {};
  const t = (en, fr, ar) => ({ en, fr, ar })[L];
  const hasRx = entries.some(e => e.type === 'rx');
  if (p.pregnant === 'yes') A.push(['warn', t('Pregnant patient: check that every medicine is safe in pregnancy.', 'Patiente enceinte : vérifier que chaque médicament est compatible avec la grossesse.', 'مريضة حامل: تحقق من أن كل دواء آمن أثناء الحمل.')]);
  if ((p.allergy || []).includes('medicine')) A.push(['warn', t('Allergic to medicines: confirm which ones' + (hasRx ? ' before this prescription.' : '.'), 'Allergie médicamenteuse : préciser lesquelles' + (hasRx ? ' avant cette ordonnance.' : '.'), 'حساسية من الأدوية: تأكد منها' + (hasRx ? ' قبل هذه الوصفة.' : '.'))]);
  if (hasRx && p.age === '0-12') A.push(['warn', t('Child: check paediatric doses.', 'Enfant : vérifier les doses pédiatriques.', 'طفل: تحقق من جرعات الأطفال.')]);
  if (hasRx && p.age === '65+') A.push(['warn', t('Patient 65+: check doses and interactions.', 'Patient de 65 ans et plus : vérifier doses et interactions.', 'مريض فوق 65: تحقق من الجرعات والتداخلات.')]);
  const risk = ['hypertension', 'heart'].filter(x => (p.chronic || []).includes(x));
  for (const e of entries) {
    if (e.type === 'pain' && e.level >= 8) A.push(['danger', t('Severe pain (' + e.level + '/10): ', 'Douleur sévère (' + e.level + '/10) : ', 'ألم شديد (' + e.level + '/10): ') + regionName(e.region, L)]);
    if (e.type === 'pain' && /chest|upperBack/.test(e.region) && risk.length) A.push(['danger', t('Chest pain with heart risk factors.', 'Douleur thoracique avec facteurs de risque cardiaque.', 'ألم في الصدر مع عوامل خطر قلبية.')]);
    if (e.type === 'sign' && e.concept === 'breathing') A.push(['danger', t('Patient signed: difficulty breathing.', 'Le patient signale une difficulté à respirer.', 'أشار المريض إلى صعوبة في التنفس.')]);
    if ((e.type === 'doctor' || e.type === 'rx') && e.answer === 'repeat') A.push(['warn', t('Patient did NOT understand a message: explain again.', 'Le patient n\'a PAS compris un message : réexpliquer.', 'المريض لم يفهم رسالة: أعد الشرح.')]);
    if (e.type === 'rx' && e.teachBack && !e.teachBack.ok) A.push(['warn', t('Teach-back failed: the patient did not show the treatment correctly.', 'Vérification échouée : le patient n\'a pas bien montré le traitement.', 'فشل التحقق: المريض لم يشرح العلاج بشكل صحيح.')]);
  }
  const byComp = entries.filter(e => e.by === 'companion').length + Object.values(p._src || {}).filter(s => s.by === 'companion').length;
  if (byComp) A.push(['info', t(byComp + ' answer(s) given by the companion, not the patient.', byComp + ' réponse(s) donnée(s) par l\'accompagnant, pas par le patient.', byComp + ' إجابة من المرافق وليس من المريض.')]);
  return A;
}
function renderAlerts() {
  const box = $('alerts');
  if (!box) return;
  const list = alertsList();
  box.hidden = !list.length;
  box.innerHTML = '<b>⚠ Alerts for the doctor <small>(not a diagnosis)</small></b><ul>' + list.map(([lvl, msg]) => '<li class="' + lvl + '"' + (prefs.lang === 'ar' ? ' dir="rtl"' : '') + '>' + esc(msg) + '</li>').join('') + '</ul>';
}

// ---- Teach-back: the patient shows they understood the treatment ------------------------
function teachBack(entry, i = 0, results = []) {
  const m = entry.meds[i];
  if (!m) {
    const ok = results.every(r => r.ok);
    entry.answer = 'ok';
    entry.teachBack = { ok, wrong: results.filter(r => !r.ok).map(r => r.what) };
    renderLog();
    if (prefs.autoSpeak) speak(entryText(entry, prefs.lang));
    render(ok ? 'Well done ✓' : 'Let\'s watch it again', '<p class="picked">' + (ok ? '👍 You know how to take your treatment.' : '🔁 Some answers were not right. The doctor has been told.') + '</p>',
      [[ok ? 'Home' : '▶ Watch again', ok ? home : () => rxPlayer(entry)], ['Home', home]]);
    return;
  }
  const f = FORMS[m.form];
  // Question 1: how to take it (correct form among 3)
  const others = Object.keys(FORMS).filter(k => k !== m.form).sort(() => Math.random() - .5).slice(0, 2);
  const choices = [m.form, ...others].sort(() => Math.random() - .5);
  render('Show me: how do you take it?', '<p class="eyebrow">' + esc(m.name || f.icon) + ' · check ' + (i + 1) + '/' + entry.meds.length + '</p><div class="options">' +
    choices.map(k => '<button class="option" data-form="' + k + '"><span class="big">' + FORMS[k].icon + '</span>' + esc(FORMS[k][prefs.lang]) + '</button>').join('') + '</div>');
  for (const b of stage.querySelectorAll('[data-form]')) b.onclick = () => {
    const howOk = b.dataset.form === m.form;
    // Question 2: when (tap the moments of the day)
    const picked = new Set();
    const drawWhen = () => {
      render('Show me: when do you take it?', '<p class="note">Tap all the moments, then Check.</p><div class="options">' + Object.entries(TIMES).map(([id, t]) =>
        '<button class="option" data-time="' + id + '" aria-pressed="' + picked.has(id) + '"><span class="big">' + t.icon + '</span>' + esc(t.short[prefs.lang]) + '</button>').join('') + '</div>',
        [['Check ✓', () => {
          const whenOk = picked.size === m.times.length && m.times.every(t => picked.has(t));
          results.push({ ok: howOk && whenOk, what: (m.name || f[prefs.lang]) + (howOk ? '' : ' (how)') + (whenOk ? '' : ' (when)') });
          teachBack(entry, i + 1, results);
        }]]);
      stage.querySelector('.actions button').disabled = !picked.size;
      for (const t of stage.querySelectorAll('[data-time]')) t.onclick = () => { picked.has(t.dataset.time) ? picked.delete(t.dataset.time) : picked.add(t.dataset.time); drawWhen(); };
    };
    drawWhen();
  };
}

// ---- Wiring --------------------------------------------------------------------
function showTab(doctor) {
  $('patient').hidden = doctor;
  $('doctor').hidden = !doctor;
  $('tabPatient').classList.toggle('active', !doctor);
  $('tabDoctor').classList.toggle('active', doctor);
  $('tabPatient').setAttribute('aria-pressed', !doctor);
  $('tabDoctor').setAttribute('aria-pressed', doctor);
}
$('tabPatient').onclick = () => showTab(false);
$('tabDoctor').onclick = () => showTab(true);
$('stop').onclick = home;
$('reset').onclick = () => {
  if (entries.length && !confirm('Start a new consultation? The current one is cleared.')) return;
  entries = []; pain = {}; companionMode = null; responder = 'patient';
  if (user?.role === 'doctor') { linked = null; learned.setPersonal([]); renderFile(); }
  profile = user?.role === 'patient' && user.profile ? structuredClone(user.profile) : {};
  renderLog(); showTab(false); home();
};
// ---- Side menu (☰) --------------------------------------------------------------------
function menu(open) {
  $('drawer').hidden = !open;
  $('scrim').hidden = !open;
  $('menuBtn').setAttribute('aria-expanded', open);
  if (open) $('menuClose').focus(); else $('menuBtn').focus();
}
function updateMenuUser() {
  $('drawerName').textContent = user ? user.name : 'Murafiqi';
  $('drawerRole').textContent = !user ? '' : user.guest ? 'Guest visit' : user.role === 'doctor' ? 'Doctor' : 'Patient';
}
// Brand: stretch مرافقي with kashida (ـ, Arabic elongation) to the exact width of "Murafiqi".
// Kashida can only go after letters that join the next one: م, ف and ق.
function fitBrand() {
  const latin = document.querySelector('.brand-text'), ar = document.querySelector('.brand-ar');
  if (!latin || !ar) return;
  // measure the words themselves (not their boxes)
  const textWidth = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
  const target = textWidth(latin), parts = ['م', 'را', 'ف', 'ق', 'ي'], slots = [0, 2, 3];
  let n = 0;
  const build = k => { const add = [0, 0, 0, 0, 0]; for (let i = 0; i < k; i++) add[slots[i % 3]]++; return parts.map((p, i) => p + 'ـ'.repeat(add[i])).join(''); };
  ar.textContent = build(0);
  while (n < 40 && textWidth(ar) < target - 0.5) ar.textContent = build(++n);
  if (n && textWidth(ar) > target + 2) ar.textContent = build(n - 1); // closest without overflowing
}
fitBrand();
document.fonts?.ready.then(fitBrand);
window.addEventListener('resize', fitBrand);
$('menuBtn').onclick = () => menu(true);
$('menuClose').onclick = () => menu(false);
$('scrim').onclick = () => menu(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('drawer').hidden) menu(false); });

$('docSecurity').onclick = () => { showTab(false); securitySetup(stage, user, u => { user = u; $('docSecurity').textContent = '🔐 Security (2FA)' + (u.twoFactor ? ' ✅' : ''); showTab(true); }); };
$('logout').onclick = async () => {
  menu(false);
  if (!confirm('Log out?')) return;
  if (!user?.guest) await logout();
  stopCamera(); entries = []; pain = {}; profile = {}; user = null; linked = null; learned.setPersonal([]); renderLog();
  signIn();
};
$('lang').innerHTML = Object.entries(LANGS).map(([k, l]) => '<option value="' + k + '">' + l.name + '</option>').join('');
$('lang').value = prefs.lang;
$('lang').onchange = e => { prefs.lang = e.target.value; savePrefs(); renderLog(); renderBank(); renderRxForm(); };
$('rxAdd').onclick = addDraft;
$('rxSend').onclick = sendRx;
renderRxForm();
$('freeSend').onclick = () => {
  const text = $('freeText').value.trim();
  if (!text) return;
  $('freeText').value = '';
  const phrase = PHRASES.find(p => p.id === matchPhrase(text));
  if (phrase) { // typed a ready message: play its full sign video
    $('glossHint').textContent = 'Sent as the ready message: ' + phrase[prefs.lang];
    sendToPatient({ phrase: phrase.id, kind: phrase.kind });
    return;
  }
  const gloss = glossFor(text);
  $('glossHint').textContent = gloss.length ? 'Signs shown: ' + gloss.map(id => clipName(id)).join(' → ') : 'No known sign in this message: the patient sees the text only.';
  sendToPatient({ text, gloss, kind: 'instruction' });
};
$('freeText').oninput = () => {
  const phrase = PHRASES.find(p => p.id === matchPhrase($('freeText').value));
  const gloss = glossFor($('freeText').value);
  $('glossHint').textContent = phrase ? 'Will sign the ready message: ' + phrase[prefs.lang]
    : gloss.length ? 'Will sign: ' + gloss.map(id => clipName(id)).join(' → ') : '';
};
renderBank();
$('autoSpeak').checked = prefs.autoSpeak;
$('autoSpeak').onchange = e => { prefs.autoSpeak = e.target.checked; savePrefs(); };
$('speakAnam').checked = prefs.speakAnamnesis;
$('speakAnam').onchange = e => { prefs.speakAnamnesis = e.target.checked; savePrefs(); renderLog(); };
window.speechSynthesis?.getVoices(); // warm up voice list
window.addEventListener('pagehide', stopCamera);
renderLog();

// ---- Start: login -> demo -> anamnèse / home ------------------------------------
function screen(name) { // 'auth' | 'app'
  document.body.classList.toggle('logged-out', name === 'auth');
  $('auth').hidden = name !== 'auth';
  if (name !== 'auth') $('authBox').replaceChildren(); // drop the login form once inside
  if (name === 'auth') { $('patient').hidden = true; $('doctor').hidden = true; }
}
function signIn() {
  screen('auth');
  user = null; updateMenuUser();
  showAuth($('authBox'), enter);
}
let pendingProfile = null; // guest's anamnèse kept while they create an account
function guestToAccount() {
  pendingProfile = isComplete(profile) ? structuredClone(profile) : null;
  user = null;
  screen('auth');
  showAuth($('authBox'), enter, 'signup');
}
async function enter(account) {
  user = account;
  if (pendingProfile && user.role === 'patient' && !user.guest && !user.profile) {
    try { user = (await api('me/profile', { method: 'PUT', data: { profile: pendingProfile } })).user; } catch {}
  }
  pendingProfile = null;
  linked = null; companionMode = null; responder = 'patient';
  learned.setPersonal(user.role === 'patient' ? user.signs || [] : []);
  renderFile();
  if (!user.guest) outbox.flush();
  updateNet();
  profile = user.role === 'patient' && user.profile ? structuredClone(user.profile) : {};
  entries = [];
  if (user.role === 'patient' && isComplete(profile)) entries.push({ type: 'profile', profile: structuredClone(profile), time: new Date() });
  renderLog();
  $('docHello').textContent = hello();
  updateMenuUser();
  $('docSecurity').textContent = '🔐 Security (2FA)' + (user.twoFactor ? ' ✅' : '');
  renderMyPatients();
  screen('app');
  showTab(false);
  demo(stage, user, () => {
    if (user.role === 'doctor') { home(); showTab(true); } else home();
  });
}
// Interface language (FR default, EN, AR right-to-left)
$('uiLang').innerHTML = Object.entries(UI_LANGS).map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join('');
$('uiLang').value = prefs.uiLang;
setUiLang(prefs.uiLang);
$('uiLang').onchange = e => {
  prefs.uiLang = prefs.lang = e.target.value;
  savePrefs();
  menu(false);
  setUiLang(prefs.uiLang);
  $('lang').value = prefs.lang;
  renderLog(); renderBank(); renderRxForm(); renderFile();
  if (user && !$('patient').hidden) home();          // redraw data texts (body parts, answers…) in the new language
};
async function loadSignCatalogue() {
  try { learned.setTeam((await api('signs')).team); } catch {}
}
loadSignCatalogue();
currentUser().then(u => (u ? enter(u) : signIn()));
// Offline: keep the app shell cached so it opens without network.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
