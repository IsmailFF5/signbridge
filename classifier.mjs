// Learn-by-example sign recognizer. The team records a few samples of each
// sign (any sign language, including a patient's own home signs); live video
// is compared to those samples with nearest-neighbour matching on MediaPipe
// hand landmarks. Works for static hand shapes and short movements.

const STORE = 'signbridge.templates.v1';
export const WINDOW_MS = 1500; // length of one sign sample
const STEPS = 10;              // frames per resampled sample
const ABSENT = 2.5;            // cost when one sample has a hand and the other doesn't

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// One video frame -> two hand slots (sorted left-to-right in the image).
function frameFeature(hands, aspect, flipX = false) {
  const list = hands.map(h => h.map(p => ({ x: flipX ? 1 - p.x : p.x, y: p.y * aspect })))
    .sort((a, b) => a[0].x - b[0].x).slice(0, 2);
  return [0, 1].map(i => {
    const h = list[i];
    if (!h) return null;
    const w = h[0], scale = dist(w, h[9]) || 1e-3;
    const shape = [];
    for (let j = 1; j < 21; j++) shape.push((h[j].x - w.x) / scale, (h[j].y - w.y) / scale);
    return { shape, pos: [w.x * 2, w.y * 2] };
  });
}

// Timed frames -> fixed-length sequence covering the last WINDOW_MS.
export function sample(frames, aspect, flipX = false) {
  if (!frames.length) return null;
  const end = frames.at(-1).time, start = end - WINDOW_MS;
  const seq = [];
  let k = 0;
  for (let i = 0; i < STEPS; i++) {
    const t = start + (WINDOW_MS * i) / (STEPS - 1);
    while (k < frames.length - 1 && Math.abs(frames[k + 1].time - t) <= Math.abs(frames[k].time - t)) k++;
    seq.push(frameFeature(frames[k].hands, aspect, flipX));
  }
  const handFrames = seq.filter(f => f[0]).length;
  return handFrames >= STEPS * 0.6 ? seq : null; // need hands in most of the window
}

function slotDistance(a, b) {
  if (!a && !b) return 0;
  if (!a || !b) return ABSENT;
  let s = 0;
  for (let i = 0; i < a.shape.length; i++) s += Math.abs(a.shape[i] - b.shape[i]);
  s /= a.shape.length;
  const p = Math.abs(a.pos[0] - b.pos[0]) + Math.abs(a.pos[1] - b.pos[1]);
  return s + 0.5 * p;
}
const seqDistance = (a, b) =>
  a.reduce((sum, f, i) => sum + (slotDistance(f[0], b[i][0]) + slotDistance(f[1], b[i][1])) / 2, 0) / a.length;

const validSamples = list => Array.isArray(list) ? list.filter(t =>
  t && typeof t.label === 'string' && Array.isArray(t.seq) &&
  t.seq.length === STEPS && t.seq.every(frame => Array.isArray(frame) &&
    frame.length === 2 && frame.every(slot => slot === null ||
      (Array.isArray(slot?.shape) && slot.shape.length === 40 && slot.shape.every(Number.isFinite) &&
       Array.isArray(slot.pos) && slot.pos.length === 2 && slot.pos.every(Number.isFinite))))) : [];

// ---- Template storage --------------------------------------------------------
let templates = [];
try { templates = validSamples(JSON.parse(localStorage.getItem(STORE) || '[]')); } catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(templates)); } catch {} };

// Recorded samples per label (mirrored copies are not counted).
export const counts = () => templates.reduce((m, t) => (t.mirror || (m[t.label] = (m[t.label] || 0) + 1), m), {});
export function addTemplate(label, seq, mirrored) {
  templates.push({ label, seq });
  if (mirrored) templates.push({ label, seq: mirrored, mirror: true }); // left/right-handed signers
  save();
}
export function removeLabel(label) { templates = templates.filter(t => t.label !== label); save(); }
export function exportJson() { return JSON.stringify({ version: 1, templates }); }
export function importJson(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data.templates)) throw new Error('Not a Murafiqi sign file');
  templates = validSamples(data.templates);
  save();
  return templates.length;
}

// Sensitivity 1 (strict) .. 5 (loose) scales the acceptance threshold.
// The logged-in (or opened) patient's own home signs; slightly preferred.
let personal = [];
export const setPersonal = list => { personal = validSamples(list); };
// Team samples shared by every device, loaded from the database (sign_samples with no patient).
let team = [];
export const setTeam = list => { team = validSamples(list); };
export const localTemplates = () => templates;

export function classify(seq, sensitivity = 3, personalOnly = false) {
  if (!seq) return null;
  const ownSamples = personal.map(p => ({ ...p, personal: true }));
  const candidates = personalOnly ? ownSamples : [...templates, ...team, ...ownSamples];
  if (!candidates.length) return null;
  const best = Object.create(null);
  for (const t of candidates) {
    const d = seqDistance(seq, t.seq) * (t.personal ? 0.9 : 1);
    if (!(t.label in best) || d < best[t.label]) best[t.label] = d;
  }
  const ranked = Object.entries(best).sort((a, b) => a[1] - b[1]);
  const [label, d] = ranked[0];
  const runnerUp = ranked[1]?.[1] ?? Infinity;
  const threshold = 0.2 + 0.07 * sensitivity; // 0.27 (strict) .. 0.55 (loose); default 0.41
  const accepted = d < threshold && d < runnerUp * 0.85;
  return { label: accepted ? label : null, nearest: label, distance: d, threshold };
}
