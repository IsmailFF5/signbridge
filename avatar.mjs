// Animated "doll" interpreter. When no signer video is recorded for a message,
// this character acts it out with simple medical gestures (hand to mouth,
// hand on forehead, lying down...). It is a visual aid for the prototype, not
// a certified sign-language translation: recorded LSM videos take priority.

const SH = { R: [76, 108], L: [124, 108] };     // shoulders (R = doll's right, on the viewer's left)
const UPPER = 40, FORE = 40;
const REST = { R: [69, 184], L: [131, 184] };
const MOUTH = [100, 78], FOREHEAD = [100, 44], CHEST = [100, 126], BELLY = [100, 156];

export function dollSvg() {
  return `<svg class="doll" viewBox="-30 -10 260 280" role="img" aria-label="Animated interpreter">
  <defs>
    <linearGradient id="dShirt" x1="0" x2="1"><stop offset="0" stop-color="#6fb6ec"/><stop offset=".5" stop-color="#a9d6f6"/><stop offset="1" stop-color="#6fb6ec"/></linearGradient>
    <radialGradient id="dSkin" cx=".45" cy=".4"><stop offset="0" stop-color="#fbe3d2"/><stop offset="1" stop-color="#eebc9c"/></radialGradient>
  </defs>
  <ellipse cx="100" cy="258" rx="48" ry="6" fill="#00000033"/>
  <g id="dBody">
    <rect x="81" y="184" width="17" height="66" rx="8" fill="#1d5f9c"/>
    <rect x="102" y="184" width="17" height="66" rx="8" fill="#1d5f9c"/>
    <ellipse cx="88" cy="252" rx="12" ry="6" fill="#123d66"/><ellipse cx="112" cy="252" rx="12" ry="6" fill="#123d66"/>
    <g id="dTorso"><rect x="70" y="98" width="60" height="92" rx="22" fill="url(#dShirt)" stroke="#3f8fcf" stroke-width="1.5"/>
      <path d="M90 99 L100 112 L110 99" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></g>
    <g id="dHead">
      <rect x="93" y="84" width="14" height="18" rx="6" fill="#eebc9c"/>
      <circle cx="100" cy="58" r="30" fill="url(#dSkin)" stroke="#d9a383" stroke-width="1.2"/>
      <path d="M70 56 Q70 24 100 24 Q130 24 130 56 Q124 38 100 36 Q78 38 70 56 Z" fill="#4a2f22"/>
      <g id="dEyes"><circle cx="89" cy="58" r="3.4" fill="#1d2b36"/><circle cx="111" cy="58" r="3.4" fill="#1d2b36"/></g>
      <circle cx="82" cy="68" r="4.5" fill="#f4a3a3" opacity=".6"/><circle cx="118" cy="68" r="4.5" fill="#f4a3a3" opacity=".6"/>
      <ellipse id="dMouth" cx="100" cy="75" rx="7" ry="2" fill="#8c3b3b"/>
    </g>
    <g id="dArms" stroke-linecap="round">
      <line id="dRu" stroke="#6fb6ec" stroke-width="15"/><line id="dRf" stroke="#eebc9c" stroke-width="12"/><circle id="dRh" r="8.5" fill="#f3cdb2" stroke="#d9a383"/>
      <line id="dLu" stroke="#6fb6ec" stroke-width="15"/><line id="dLf" stroke="#eebc9c" stroke-width="12"/><circle id="dLh" r="8.5" fill="#f3cdb2" stroke="#d9a383"/>
    </g>
    <g id="dCup" opacity="0"><path d="M-9 -15 L9 -15 L7 10 L-7 10 Z" fill="#cfe9fb" stroke="#2b78bd" stroke-width="1.5"/><path d="M-8 -8 L8 -8 L6.5 9 L-6.5 9 Z" fill="#5db4f0"/>
      <g id="dFizz" opacity="0" fill="#fff"><circle cx="-3" cy="2" r="1.6"/><circle cx="2" cy="-2" r="1.3"/><circle cx="4" cy="4" r="1.8"/><circle cx="-1" cy="-5" r="1.1"/></g></g>
    <g id="dSpoon" opacity="0"><ellipse cx="0" cy="-6" rx="6" ry="4" fill="#dfe6ee" stroke="#6b7c8f" stroke-width="1.2"/><ellipse cx="0" cy="-6.5" rx="4" ry="2.4" fill="#c0563f"/><rect x="-1.5" y="-2" width="3" height="16" rx="1.5" fill="#9aa8b6"/></g>
    <g id="dDrop" opacity="0"><rect x="-5" y="-4" width="10" height="16" rx="3" fill="#fff" stroke="#2b78bd" stroke-width="1.3"/><path d="M-2.5 -4 L0 -12 L2.5 -4 Z" fill="#2b78bd"/><path id="dDropFall" d="M0 -16 q-3 4 0 6 q3 -2 0 -6 Z" fill="#5db4f0" opacity="0"/></g>
    <g id="dTube" opacity="0"><rect x="-4" y="-14" width="8" height="22" rx="3" fill="#f1f5f9" stroke="#6b7c8f" stroke-width="1.2"/><rect x="-2.5" y="-18" width="5" height="5" rx="1" fill="#2b78bd"/></g>
    <g id="dInhaler" opacity="0"><rect x="-6" y="-16" width="12" height="20" rx="4" fill="#5db4f0" stroke="#1d5f9c" stroke-width="1.3"/><rect x="-5" y="2" width="14" height="7" rx="2" fill="#1d5f9c"/></g>
    <text id="dThumbUp" opacity="0" font-size="30" text-anchor="middle" dominant-baseline="central">👍</text>
    <text id="dThumbDown" opacity="0" font-size="30" text-anchor="middle" dominant-baseline="central">👎</text>
    <g id="dPlate" opacity="0"><ellipse cx="0" cy="0" rx="16" ry="5" fill="#fff" stroke="#9aa8b6" stroke-width="1.4"/><ellipse cx="0" cy="-2" rx="8" ry="3" fill="#f2b45c"/></g>
    <g id="dPill" opacity="0"><rect x="-9" y="-4" width="18" height="8" rx="4" fill="#fff" stroke="#e5534b" stroke-width="1.5"/><rect x="0" y="-4" width="9" height="8" rx="4" fill="#e5534b"/></g>
    <g id="dHeat" opacity="0" fill="none" stroke="#e5534b" stroke-width="2.5" stroke-linecap="round">
      <path d="M84 18 q-4 -6 0 -12"/><path d="M100 14 q-4 -6 0 -12"/><path d="M116 18 q-4 -6 0 -12"/></g>
    <g id="dZ" opacity="0" fill="#2b78bd" font-weight="800" font-family="system-ui,sans-serif"><text x="138" y="40" font-size="18">z</text><text x="152" y="24" font-size="24">Z</text></g>
  </g>
  <g id="dNo" opacity="0" fill="none" stroke="#e5534b" stroke-width="9" stroke-linecap="round"><circle cx="100" cy="130" r="96" fill="#e5534b14"/><path d="M32 62 L168 198"/></g>
  <g id="dAsk" opacity="0"><circle cx="168" cy="40" r="20" fill="#fff" stroke="#2b78bd" stroke-width="2"/><text x="168" y="49" text-anchor="middle" font-size="26" font-weight="800" fill="#2b78bd" font-family="system-ui,sans-serif">?</text></g>
</svg>`;
}

// Keyframes: t in 0..1; R/L = hand targets; mouth 0..1; head/body = degrees;
// torso = scale; cup/pill = which hand holds it; heat/z/ask = opacity.
const K = (t, o = {}) => ({ t, ...o });
const wave = (n, a, b) => Array.from({ length: n }, (_, i) => i % 2 ? b : a);
const seq = (pts, from = 0.15, to = 0.85, key = 'R', extra = {}) =>
  pts.map((p, i) => K(from + (to - from) * i / Math.max(1, pts.length - 1), { [key]: p, ...extra }));

const ACTIONS = {
  // Doctor questions
  'q-where':   [K(0), K(.2, { R: [42, 140], L: [158, 140], head: -12 }), K(.75, { R: [42, 140], L: [158, 140], head: 12 }), K(1)],
  'q-since':   [K(0), K(.15, { L: [114, 150] }), ...seq(wave(6, [104, 146], [106, 136]), .25, .8, 'R', { L: [114, 150] }), K(1)],
  'q-fever':   [K(0), K(.25, { R: FOREHEAD, heat: 1 }), K(.75, { R: FOREHEAD, heat: 1, head: -8 }), K(1)],
  'q-press':   [K(0), ...seq(wave(5, [106, 148], [104, 160]), .2, .8, 'R'), K(1)],
  'q-meds':    [K(0), K(.25, { R: [98, 120], pill: 'R' }), K(.75, { R: [98, 120], pill: 'R', L: [158, 140], head: 10 }), K(1, { pill: 'R' })],
  'q-allergy': [K(0), K(.15, { L: [130, 150] }), ...seq(wave(6, [126, 140], [130, 162]), .25, .8, 'R', { L: [130, 150] }), K(1)],
  'q-eat':     [K(0), ...seq(wave(5, MOUTH, [96, 102]), .2, .85, 'R', { mouth: .5 }), K(1)],
  // Doctor instructions
  'i-mouth':   [K(0), K(.25, { R: [92, 92] }), K(.35, { R: [92, 92], mouth: 1 }), K(.8, { R: [92, 92], mouth: 1 }), K(1)],
  'i-breathe': [K(0), K(.2, { R: [92, 128], L: [108, 128] }), K(.5, { R: [90, 124], L: [110, 124], torso: 1.08, mouth: .6, head: -6 }),
                K(.8, { R: [92, 128], L: [108, 128], torso: 1 }), K(1)],
  'i-lie':     [K(0), K(.25, { R: [78, 64], L: [80, 76], head: -22, z: 1 }), K(.55, { R: [78, 64], L: [80, 76], head: -22, body: -72, z: 1 }),
                K(.85, { R: [78, 64], L: [80, 76], head: -22, body: -72, z: 1 }), K(1)],
  'i-pill':    [K(0, { pill: 'R' }), K(.3, { R: [96, 120], pill: 'R' }), K(.55, { R: MOUTH, pill: 'R', mouth: .8 }), K(.75, { R: MOUTH, mouth: .2 }), K(1)],
  'i-water':   [K(0, { cup: 'R' }), K(.3, { R: [94, 112], cup: 'R' }), K(.5, { R: [98, 82], cup: 'R', head: -12 }), K(.8, { R: [98, 82], cup: 'R', head: -12 }), K(1, { cup: 'R' })],
  'i-rest':    [K(0), K(.3, { R: [78, 64], L: [80, 76], head: -22, z: 1 }), K(.8, { R: [78, 64], L: [80, 76], head: -22, z: 1 }), K(1)],
  'i-back':    [K(0), ...seq(wave(5, [34, 96], [46, 86]), .1, .5, 'R'), K(.65, { R: [60, 200] }), K(.85, { R: [60, 200] }), K(1)],
  'i-hospital':[K(0), K(.25, { R: [10, 104] }), K(.4, { R: [16, 112] }), K(.55, { R: [10, 104] }), K(.85, { R: [10, 104] }), K(1)],
  'i-calm':    [K(0), K(.25, { R: [62, 146], L: [138, 146] }), K(.55, { R: [62, 170], L: [138, 170], head: 6 }), K(.75, { R: [62, 150], L: [138, 150], head: -4 }), K(1)],
  // Sign concepts (used for free-text messages)
  pain:      [K(0), ...seq(wave(5, [[93, 126], [107, 126]], [[86, 126], [114, 126]]), .2, .8, 'both'), K(1)],
  fever:     null, medicine: null, water: null,
  head:      [K(0), K(.3, { R: [92, 26] }), K(.75, { R: [92, 26] }), K(1)],
  stomach:   [K(0), ...seq([[92, 150], [108, 150], [108, 164], [92, 164], [92, 150]], .2, .85, 'R'), K(1)],
  chest:     [K(0), K(.3, { R: CHEST }), K(.75, { R: CHEST }), K(1)],
  cough:     [K(0), K(.2, { R: [96, 84] }), K(.35, { R: [96, 84], head: 10, mouth: .6 }), K(.5, { R: [96, 84] }), K(.65, { R: [96, 84], head: 10, mouth: .6 }), K(1)],
  breathing: null,
  dizzy:     [K(0), ...seq([[90, 36], [106, 30], [114, 42], [100, 50], [88, 40], [104, 30]], .15, .85, 'R', { head: 8 }), K(1)],
  nausea:    [K(0), K(.3, { R: BELLY, L: [104, 84], mouth: .4 }), K(.8, { R: BELLY, L: [104, 84], mouth: .4 }), K(1)],
  yes:       [K(0), K(.2, { head: 14 }), K(.35, { head: -4 }), K(.5, { head: 14 }), K(.65, { head: -4 }), K(1)],
  no:        [K(0), K(.2, { head: -16 }), K(.35, { head: 16 }), K(.5, { head: -16 }), K(.65, { head: 16 }), K(1)],
  // Medicines: how to take them (cup / pill / spoon / drop / tube / inhaler / plate = which hand holds it)
  'take-swallow':  [K(0, { pill: 'R', cup: 'L' }), K(.22, { R: MOUTH, pill: 'R', cup: 'L', mouth: .9 }), K(.36, { R: [74, 150], cup: 'L', mouth: .1 }),
                    K(.58, { R: [74, 150], L: [104, 80], cup: 'L', head: -14 }), K(.84, { R: [74, 150], L: [104, 80], cup: 'L', head: -14 }), K(1, { cup: 'L' })],
  'take-dissolve': [K(0, { pill: 'R', cup: 'L', L: [122, 146] }), K(.18, { R: [118, 118], pill: 'R', cup: 'L', L: [122, 146] }),
                    K(.28, { R: [112, 126], cup: 'L', L: [122, 146], fizz: 1 }), K(.36, { R: [116, 130], cup: 'L', L: [122, 146], fizz: 1 }),
                    K(.44, { R: [110, 130], cup: 'L', L: [122, 146], fizz: 1 }), K(.52, { R: [116, 130], cup: 'L', L: [122, 146], fizz: 1 }),
                    K(.7, { R: [74, 150], L: [104, 80], cup: 'L', head: -14, fizz: .6 }), K(.88, { R: [74, 150], L: [104, 80], cup: 'L', head: -14, fizz: .6 }), K(1, { cup: 'L' })],
  'take-chew':     [K(0, { pill: 'R' }), K(.22, { R: MOUTH, pill: 'R', mouth: .8 }), K(.34, { R: [74, 150], mouth: .1 }), K(.44, { R: [74, 150], mouth: .7 }),
                    K(.54, { R: [74, 150], mouth: .1, head: 4 }), K(.64, { R: [74, 150], mouth: .7 }), K(.74, { R: [74, 150], mouth: .1, head: 4 }), K(.84, { R: [74, 150], mouth: .7 }), K(1)],
  'take-syrup':    [K(0, { spoon: 'R' }), K(.25, { R: [100, 124], spoon: 'R' }), K(.5, { R: [100, 92], spoon: 'R', mouth: .9 }), K(.7, { R: [100, 92], spoon: 'R', mouth: .2 }), K(1, { spoon: 'R' })],
  'take-drops':    [K(0, { drop: 'R' }), K(.25, { R: [90, 30], drop: 'R', head: -16 }), K(.45, { R: [90, 30], drop: 'R', head: -16, dropfall: 1 }),
                    K(.6, { R: [90, 30], drop: 'R', head: -16 }), K(.75, { R: [90, 30], drop: 'R', head: -16, dropfall: 1 }), K(1, { drop: 'R' })],
  'take-cream':    [K(0, { tube: 'R' }), K(.15, { L: [130, 150], R: [126, 134], tube: 'R' }), ...seq(wave(6, [124, 142], [130, 164]), .3, .85, 'R', { L: [130, 150], tube: 'R' }), K(1)],
  'take-inhaler':  [K(0, { inhaler: 'R' }), K(.25, { R: [100, 96], inhaler: 'R' }), K(.4, { R: [100, 96], inhaler: 'R', mouth: .5, torso: 1.07, head: -6 }),
                    K(.75, { R: [100, 96], inhaler: 'R', mouth: .2, torso: 1.07, head: -6 }), K(.9, { R: [74, 150], inhaler: 'R', torso: 1 }), K(1, { inhaler: 'R' })],
  // Moments of the day and meals
  'eat-meal':      [K(0, { plate: 'L', L: [116, 150] }), ...seq(wave(6, [100, 84], [110, 140]), .15, .85, 'R', { plate: 'L', L: [116, 150], mouth: .5 }), K(1, { plate: 'L', L: [116, 150] })],
  'wake':          [K(0, { z: 1, head: -20, R: [78, 64], L: [80, 76] }), K(.3, { R: [60, 30], L: [140, 30], head: 8, mouth: .9 }), K(.7, { R: [56, 26], L: [144, 26], head: 8, mouth: .9 }), K(1)],
  'noon':          [K(0), K(.3, { R: [96, 6], head: -12 }), K(.75, { R: [96, 6], head: -12 }), K(1)],
  'evening':       [K(0), K(.3, { R: [14, 132], head: 6 }), K(.75, { R: [14, 132], head: 6 }), K(1)],
  // Agreed signs (built in): thumb up = YES, thumb down = NO
  'sign-yes':  [K(0, { thumbUp: 'R' }), K(.25, { R: [66, 112], thumbUp: 'R', head: 10 }), K(.45, { R: [66, 106], thumbUp: 'R', head: -4 }), K(.65, { R: [66, 112], thumbUp: 'R', head: 10 }), K(.85, { R: [66, 106], thumbUp: 'R' }), K(1, { thumbUp: 'R' })],
  'sign-no':   [K(0, { thumbDown: 'R' }), K(.25, { R: [66, 122], thumbDown: 'R', head: -14 }), K(.45, { R: [66, 128], thumbDown: 'R', head: 14 }), K(.65, { R: [66, 122], thumbDown: 'R', head: -14 }), K(.85, { R: [66, 128], thumbDown: 'R' }), K(1, { thumbDown: 'R' })],
  // Anamnèse questions
  me:        [K(0), ...seq(wave(4, [98, 122], [98, 132]), .2, .8, 'R'), K(1)],
  blood:     [K(0), K(.25, { L: [160, 150] }), ...seq(wave(4, [140, 134], [144, 140]), .35, .8, 'R', { L: [160, 150] }), K(1)],
  surgery:   [K(0), ...seq([[84, 150], [116, 150], [84, 150], [116, 150]], .2, .85, 'R', { head: 8 }), K(1)],
  family:    [K(0), K(.25, { R: [44, 120], L: [156, 150] }), K(.5, { R: [44, 150], L: [156, 120] }), K(.75, { R: [44, 120], L: [156, 150] }), K(1)],
  pregnant:  [K(0), K(.25, { R: [78, 134], L: [122, 134] }), K(.5, { R: [66, 158], L: [134, 158], torso: 1.06 }), K(.8, { R: [82, 182], L: [118, 182], torso: 1.06 }), K(1)],
  vaccine:   [K(0), ...seq(wave(5, [134, 124], [140, 122]), .2, .85, 'R', { head: 10 }), K(1)],
  smoke:     [K(0), ...seq(wave(5, [96, 80], [74, 100]), .2, .85, 'R', { mouth: .3 }), K(1)],
  'sleep':         null,
  'days':          null,
  talk:      [K(0), K(.25, { R: [52, 150], mouth: .5 }), K(.45, { R: [60, 140], L: [142, 150], mouth: .1 }), K(.65, { R: [52, 150], L: [148, 140], mouth: .6 }), K(1)]
};
ACTIONS.fever = ACTIONS['q-fever'];
ACTIONS.medicine = ACTIONS['i-pill'];
ACTIONS.water = ACTIONS['i-water'];
ACTIONS.breathing = ACTIONS['i-breathe'];
ACTIONS.sleep = ACTIONS['i-rest'];
ACTIONS.days = ACTIONS['q-since'];
// "Don't" versions: the same movement with a red cross over the doll.
for (const id of ['swallow', 'chew']) ACTIONS['dont-' + id] = ACTIONS['take-' + id].map(k => ({ ...k, no: 1 }));
// 'both' keyframes carry [R, L] pairs
for (const list of Object.values(ACTIONS)) for (const k of list) if (k.both) { [k.R, k.L] = k.both; delete k.both; }

export const hasAction = id => id in ACTIONS;

// ---- Drawing ---------------------------------------------------------------
function elbow(side, [hx, hy]) {
  const [sx, sy] = SH[side];
  let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy);
  const max = UPPER + FORE - 0.5;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; hx = sx + dx; hy = sy + dy; }
  d = Math.max(d, 1);
  const phi = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.min(1, Math.max(-1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))));
  const a = [sx + UPPER * Math.cos(phi + alpha), sy + UPPER * Math.sin(phi + alpha)];
  const b = [sx + UPPER * Math.cos(phi - alpha), sy + UPPER * Math.sin(phi - alpha)];
  const out = side === 'R' ? (p => -p[0]) : (p => p[0]);   // elbows point away from the body
  return [out(a) >= out(b) ? a : b, [hx, hy]];
}
// Props held in a hand: [state key, svg id, offset from the hand centre]
const PROPS = [['cup', 'dCup', [0, -6]], ['pill', 'dPill', [0, -10]], ['spoon', 'dSpoon', [0, -12]], ['drop', 'dDrop', [0, -12]],
  ['tube', 'dTube', [0, -10]], ['inhaler', 'dInhaler', [0, -8]], ['plate', 'dPlate', [-6, -8]],
  ['thumbUp', 'dThumbUp', [0, -4]], ['thumbDown', 'dThumbDown', [0, 4]]];
const ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
const mix = (a, b, k) => a + (b - a) * k;
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const val = (frame, key, dflt) => frame[key] ?? dflt;

function state(frames, t) {
  let i = 1;
  while (i < frames.length - 1 && frames[i].t < t) i++;
  const a = frames[i - 1], b = frames[i], k = ease(Math.min(1, Math.max(0, (t - a.t) / ((b.t - a.t) || 1))));
  const num = (key, d) => mix(val(a, key, d), val(b, key, d), k);
  return {
    R: mixP(val(a, 'R', REST.R), val(b, 'R', REST.R), k), L: mixP(val(a, 'L', REST.L), val(b, 'L', REST.L), k),
    mouth: num('mouth', 0), head: num('head', 0), body: num('body', 0), torso: num('torso', 1),
    heat: num('heat', 0), z: num('z', 0), fizz: num('fizz', 0), dropfall: num('dropfall', 0), no: num('no', 0),
    ...Object.fromEntries(PROPS.map(([key]) => [key, a[key] || b[key]]))
  };
}

function apply(svg, s, t, question) {
  const $ = id => svg.querySelector('#' + id);
  for (const side of ['R', 'L']) {
    const [[ex, ey], [hx, hy]] = elbow(side, s[side]);
    const [sx, sy] = SH[side];
    const u = $('d' + side + 'u'), f = $('d' + side + 'f'), h = $('d' + side + 'h');
    u.setAttribute('x1', sx); u.setAttribute('y1', sy); u.setAttribute('x2', ex); u.setAttribute('y2', ey);
    f.setAttribute('x1', ex); f.setAttribute('y1', ey); f.setAttribute('x2', hx); f.setAttribute('y2', hy);
    h.setAttribute('cx', hx); h.setAttribute('cy', hy);
    for (const [key, id, [ox, oy]] of PROPS) if (s[key] === side) $(id).setAttribute('transform', `translate(${hx + ox} ${hy + oy})`);
  }
  for (const [key, id] of PROPS) $(id).setAttribute('opacity', s[key] ? 1 : 0);
  $('dFizz').setAttribute('opacity', s.fizz * (0.5 + 0.5 * Math.sin(t * 60)));
  $('dDropFall').setAttribute('opacity', s.dropfall);
  $('dNo').setAttribute('opacity', s.no);
  $('dMouth').setAttribute('ry', 2 + 7 * s.mouth);
  $('dHead').setAttribute('transform', `rotate(${s.head} 100 96)`);
  $('dTorso').setAttribute('transform', `translate(100 140) scale(${s.torso}) translate(-100 -140)`);
  // Lying down: turn around the body's centre, then lower it to the floor line.
  $('dBody').setAttribute('transform', `translate(0 ${Math.abs(s.body) * 1.1}) rotate(${s.body} 100 150)`);
  $('dHeat').setAttribute('opacity', s.heat * (0.6 + 0.4 * Math.sin(t * 40)));
  $('dZ').setAttribute('opacity', s.z);
  $('dAsk').setAttribute('opacity', question ? 1 : 0);
  const blink = (t * 3) % 1 > 0.94;
  $('dEyes').setAttribute('transform', blink ? 'translate(0 58) scale(1 0.15) translate(0 -58)' : '');
}

// Plays one action once (about 2.8 s). Resolves early if `alive()` turns false.
export function perform(svg, id, { question = false, alive = () => true, ms = 2800 } = {}) {
  const frames = ACTIONS[id] || ACTIONS.talk;
  return new Promise(resolve => {
    const start = performance.now();
    const step = now => {
      if (!alive() || !svg.isConnected) return resolve();
      const t = Math.min(1, (now - start) / ms);
      apply(svg, state(frames, t), t, question);
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}
export function pose(svg, id, t) { apply(svg, state(ACTIONS[id] || ACTIONS.talk, t), t, false); }
