// Medical body map: front/back views split into clickable regions, plus
// detailed anatomy for regions that have one (the knee for this prototype).
// "Right"/"left" always mean the PATIENT's side: on the front view the
// patient's right is on the viewer's left; on the back view it is on the right.

// en/fr/ar names. Paired parts use {s} for the side word; fr carries gender.
const PARTS = {
  head:      { en: 'head', fr: 'tête', ar: 'الرأس' },
  backHead:  { en: 'back of the head', fr: 'arrière de la tête', ar: 'مؤخرة الرأس' },
  neck:      { en: 'neck', fr: 'cou', ar: 'الرقبة' },
  chest:     { en: 'chest', fr: 'poitrine', ar: 'الصدر' },
  abdomen:   { en: 'abdomen', fr: 'ventre', ar: 'البطن' },
  pelvis:    { en: 'hip and groin area', fr: 'bassin et aine', ar: 'الحوض' },
  upperBack: { en: 'upper back', fr: 'haut du dos', ar: 'أعلى الظهر' },
  lowerBack: { en: 'lower back', fr: 'bas du dos', ar: 'أسفل الظهر' },
  buttocks:  { en: 'buttocks', fr: 'fesses', ar: 'الأرداف' },
  shoulder:  { en: '{s} shoulder', fr: 'épaule {s}', fem: true, ar: 'الكتف ({s})' },
  upperArm:  { en: '{s} arm', fr: 'bras {s}', ar: 'الذراع ({s})' },
  elbow:     { en: '{s} elbow', fr: 'coude {s}', ar: 'المرفق ({s})' },
  forearm:   { en: '{s} forearm', fr: 'avant-bras {s}', ar: 'الساعد ({s})' },
  hand:      { en: '{s} hand', fr: 'main {s}', fem: true, ar: 'اليد ({s})' },
  thigh:     { en: '{s} thigh', fr: 'cuisse {s}', fem: true, ar: 'الفخذ ({s})' },
  knee:      { en: '{s} knee', fr: 'genou {s}', ar: 'الركبة ({s})' },
  lowerLeg:  { en: '{s} lower leg', fr: 'jambe {s}', fem: true, ar: 'الساق ({s})' },
  foot:      { en: '{s} foot', fr: 'pied {s}', ar: 'القدم ({s})' },
  backThigh: { en: 'back of the {s} thigh', fr: 'arrière de la cuisse {s}', fem: true, ar: 'خلف الفخذ ({s})' },
  backKnee:  { en: 'back of the {s} knee', fr: 'arrière du genou {s}', ar: 'خلف الركبة ({s})' },
  calf:      { en: '{s} calf', fr: 'mollet {s}', ar: 'ربلة الساق ({s})' },
  heel:      { en: '{s} heel', fr: 'talon {s}', ar: 'الكعب ({s})' }
};
const SIDE = {
  r: { en: 'right', fr: ['droit', 'droite'], ar: 'يمين' },
  l: { en: 'left', fr: ['gauche', 'gauche'], ar: 'يسار' }
};

// Outline of the viewer-left half (x < 100); mirrored for the other half.
const HALF = {
  shoulder: [[68,76],[56,78],[47,90],[50,104],[66,100]],
  upperArm: [[50,104],[66,100],[64,150],[47,148],[45,124]],
  elbow:    [[47,148],[64,150],[63,168],[45,166]],
  forearm:  [[45,166],[63,168],[58,226],[42,222],[42,186]],
  hand:     [[42,222],[58,226],[56,252],[45,257],[36,244]],
  thigh:    [[69,224],[100,232],[98,300],[75,300],[69,262]],
  knee:     [[75,300],[98,300],[97,326],[76,326]],
  lowerLeg: [[76,326],[97,326],[97,346],[93,392],[80,392],[73,350]],
  foot:     [[80,392],[93,392],[99,412],[72,412],[75,400]]
};
const CENTER = {
  neck:    [[90,58],[110,58],[112,76],[88,76]],
  chest:   [[68,76],[132,76],[134,100],[130,140],[70,140],[66,100]],
  abdomen: [[70,140],[130,140],[128,196],[72,196]],
  pelvis:  [[72,196],[128,196],[131,224],[100,232],[69,224]]
};
const BACK_NAME = { chest: 'upperBack', abdomen: 'lowerBack', pelvis: 'buttocks',
  thigh: 'backThigh', knee: 'backKnee', lowerLeg: 'calf', foot: 'heel' };

// ---- Body types ---------------------------------------------------------------
// One base figure, reshaped per body type: kx = horizontal width factor by
// height (shoulders, waist, hips), sy = vertical mapping (child: bigger head,
// shorter body).
const lerp = (stops, y) => {
  for (let i = 1; i < stops.length; i++) if (y <= stops[i][0]) {
    const [y0, k0] = stops[i - 1], [y1, k1] = stops[i];
    return k0 + (k1 - k0) * (y - y0) / (y1 - y0);
  }
  return stops.at(-1)[1];
};
export const BODY_TYPES = {
  male:   { label: 'Adult man', kx: [[0,1],[70,1.16],[110,1.1],[150,1],[200,0.96],[240,1],[420,1]], head: [100, 33, 21, 26], sy: y => y },
  female: { label: 'Adult woman', kx: [[0,1],[70,0.86],[110,0.92],[160,0.78],[185,0.86],[215,1.14],[255,1.08],[320,0.97],[420,0.93]], head: [100, 34, 20, 25], sy: y => y },
  child:  { label: 'Child', kx: [[0,0.9],[70,0.86],[200,0.9],[420,0.92]], head: [100, 44, 27, 32], sy: y => y < 58 ? y : 74 + (y - 58) * 0.8 }
};
const shapeOf = type => {
  const t = BODY_TYPES[type];
  return ([x, y]) => [Math.round((100 + (x - 100) * lerp(t.kx, y)) * 10) / 10, Math.round(t.sy(y) * 10) / 10];
};

// Polygon with softly rounded corners (r in viewBox units).
const path = (pts, r = 3.5) => {
  const n = pts.length, at = (p, q, t) => [+(p[0] + (q[0] - p[0]) * t).toFixed(1), +(p[1] + (q[1] - p[1]) * t).toFixed(1)];
  let d = '';
  pts.forEach((p, i) => {
    const prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const cut = q => Math.min(r / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1), 0.45);
    const a = at(p, prev, cut(prev)), b = at(p, next, cut(next));
    d += (i ? ' L' : 'M') + a.join(' ') + ' Q' + p.join(' ') + ' ' + b.join(' ');
  });
  return d + ' Z';
};
const line = pts => 'M' + pts.map(p => p.join(' ')).join(' L');
const mirror = pts => pts.map(([x, y]) => [200 - x, y]);
const LIGHT = new Set(['hand', 'foot', 'knee', 'elbow']); // tendon-coloured parts

function build(view, type = 'male') {
  const warp = shapeOf(type), w = pts => pts.map(warp);
  const [hx, hy, rx, ry] = BODY_TYPES[type].head;
  const list = [];
  const name = part => (view === 'back' && BACK_NAME[part]) || part;
  list.push({ id: view + '-head', part: view === 'back' ? 'backHead' : 'head', tone: 'head',
    shape: '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + rx + '" ry="' + ry + '"/>' });
  for (const [part, pts] of Object.entries(CENTER))
    list.push({ id: view + '-' + part, part: name(part), shape: '<path d="' + path(w(pts)) + '"/>' });
  for (const [part, pts] of Object.entries(HALF)) {
    // Front view: viewer-left half is the patient's right. Back view: the opposite.
    const leftHalfSide = view === 'front' ? 'r' : 'l';
    const other = leftHalfSide === 'r' ? 'l' : 'r';
    const tone = LIGHT.has(part) ? 'light' : '';
    list.push({ id: view + '-' + part + '-' + leftHalfSide, part: name(part), side: leftHalfSide, tone, shape: '<path d="' + path(w(pts)) + '"/>' });
    list.push({ id: view + '-' + part + '-' + other, part: name(part), side: other, tone, shape: '<path d="' + path(w(mirror(pts))) + '"/>' });
  }
  return list;
}
export const REGIONS = Object.fromEntries([...build('front'), ...build('back')].map(r => [r.id, r]));

export function regionName(id, lang) {
  const region = REGIONS[id];
  const part = PARTS[region.part];
  if (!region.side) return part[lang];
  const side = SIDE[region.side];
  const word = lang === 'fr' ? side.fr[part.fem ? 1 : 0] : side[lang];
  return part[lang].replace('{s}', word);
}

// Muscle lines drawn over the regions (decoration only), viewer-left half.
const FIBERS = {
  front: [
    [[100,80],[100,138]], [[100,84],[84,86],[70,100]], [[52,92],[60,98],[66,97]],
    [[100,142],[100,194]], [[87,154],[113,154]], [[87,168],[113,168]], [[88,182],[112,182]], [[86,143],[88,194]],
    [[58,108],[57,146]], [[55,172],[50,218]], [[87,238],[88,296]], [[78,242],[82,292]], [[86,332],[86,386]]
  ],
  back: [
    [[100,62],[100,196]], [[91,66],[72,82],[100,108]], [[70,104],[88,140],[100,150]],
    [[100,200],[84,212],[72,222]], [[57,108],[56,146]], [[86,240],[86,296]], [[86,330],[82,372]], [[78,334],[80,368]]
  ]
};
const CHEST = { male: [[100,124],[84,126],[72,110]], female: [[72,108],[78,124],[92,124],[99,114]], child: null };

export function bodySvg(view, selected, selectable, type = 'male') {
  const warp = shapeOf(type), w = pts => pts.map(warp);
  const regions = build(view, type);
  const sideHint = view === 'front' ? ['R', 'L'] : ['L', 'R'];
  const fibers = [...FIBERS[view], ...(view === 'front' && CHEST[type] ? [CHEST[type]] : [])]
    .flatMap(pts => [line(w(pts)), line(w(mirror(pts)))]);
  return '<svg class="body" viewBox="0 0 200 420" role="group" aria-label="' + BODY_TYPES[type].label + ', ' + view + ' view">' +
    '<defs><linearGradient id="muscle" x1="0" x2="1"><stop offset="0" stop-color="#a9322a"/><stop offset=".5" stop-color="#d8604c"/><stop offset="1" stop-color="#a9322a"/></linearGradient>' +
    '<linearGradient id="tendon" x1="0" x2="1"><stop offset="0" stop-color="#e4c7ad"/><stop offset=".5" stop-color="#f6e8da"/><stop offset="1" stop-color="#e4c7ad"/></linearGradient>' +
    '<radialGradient id="skull" cx=".45" cy=".4"><stop offset="0" stop-color="#e9a08c"/><stop offset="1" stop-color="#b9493b"/></radialGradient></defs>' +
    '<text class="side-hint" x="8" y="200">' + sideHint[0] + '</text><text class="side-hint" x="182" y="200">' + sideHint[1] + '</text>' +
    regions.map(r => '<g class="region ' + (r.tone || '') + (r.id === selected ? ' selected' : '') + '" data-region="' + r.id + '"' +
      (selectable ? ' role="button" tabindex="0" aria-label="' + regionName(r.id, 'en') + '"' : '') + '>' + r.shape + '</g>').join('') +
    '<path class="fibers" d="' + fibers.join(' ') + '"/>' +
    '</svg>';
}

// ---- Detailed anatomy -------------------------------------------------------
// Front view of a RIGHT knee (lateral side = viewer's left). A left knee is
// drawn mirrored so medial/lateral stay anatomically correct.
const KNEE = [
  { id: 'femur', kind: 'bone', en: 'Femur (thigh bone)', fr: 'Fémur', ar: 'عظم الفخذ',
    shape: '<path d="M78 0 L142 0 L146 104 Q150 134 128 140 Q116 140 112 128 L108 128 Q104 140 92 140 Q70 134 74 104 Z"/>' },
  { id: 'tibia', kind: 'bone', en: 'Tibia (shin bone)', fr: 'Tibia', ar: 'عظم الظنبوب',
    shape: '<path d="M74 172 Q72 158 88 158 L132 158 Q148 158 146 172 L136 204 L130 300 L96 300 L90 204 Z"/>' },
  { id: 'fibula', kind: 'bone', en: 'Fibula', fr: 'Fibula (péroné)', ar: 'عظم الشظية',
    shape: '<path d="M50 186 Q48 174 60 174 Q70 176 68 190 L64 300 L55 300 Z"/>' },
  { id: 'lat-meniscus', kind: 'meniscus', en: 'Lateral meniscus', fr: 'Ménisque latéral', ar: 'الغضروف الهلالي الوحشي',
    shape: '<path d="M74 150 Q90 142 106 148 L106 156 L76 157 Z"/>' },
  { id: 'med-meniscus', kind: 'meniscus', en: 'Medial meniscus', fr: 'Ménisque médial', ar: 'الغضروف الهلالي الإنسي',
    shape: '<path d="M114 148 Q130 142 146 150 L144 157 L114 156 Z"/>' },
  { id: 'acl', kind: 'ligament', en: 'Anterior cruciate ligament (ACL)', fr: 'Ligament croisé antérieur (LCA)', ar: 'الرباط الصليبي الأمامي',
    shape: '<path class="band" d="M93 120 L125 166"/>' },
  { id: 'pcl', kind: 'ligament', en: 'Posterior cruciate ligament (PCL)', fr: 'Ligament croisé postérieur (LCP)', ar: 'الرباط الصليبي الخلفي',
    shape: '<path class="band" d="M127 120 L95 166"/>' },
  { id: 'mcl', kind: 'ligament', en: 'Medial collateral ligament (MCL)', fr: 'Ligament collatéral médial', ar: 'الرباط الجانبي الإنسي',
    shape: '<path d="M144 96 L154 98 L148 222 L138 220 Z"/>' },
  { id: 'lcl', kind: 'ligament', en: 'Lateral collateral ligament (LCL)', fr: 'Ligament collatéral latéral', ar: 'الرباط الجانبي الوحشي',
    shape: '<path d="M66 96 L76 98 L62 186 L52 182 Z"/>' },
  { id: 'patella', kind: 'bone', en: 'Kneecap (patella)', fr: 'Rotule', ar: 'الرضفة',
    shape: '<ellipse cx="110" cy="88" rx="20" ry="24"/>' }
];
const DETAILS = { knee: KNEE, backKnee: KNEE };

export const hasDetail = regionId => Boolean(DETAILS[REGIONS[regionId]?.part]);
export const structures = regionId => DETAILS[REGIONS[regionId].part] || [];
export const structureName = (regionId, structureId, lang) =>
  structures(regionId).find(s => s.id === structureId)?.[lang];

export function detailSvg(regionId, selected) {
  const flip = REGIONS[regionId].side === 'l' ? ' transform="translate(200 0) scale(-1 1)"' : '';
  return '<svg class="detail" viewBox="0 0 200 300" role="group" aria-label="Knee anatomy">' +
    '<g' + flip + '>' + structures(regionId).map(s =>
      '<g class="structure ' + s.kind + (s.id === selected ? ' selected' : '') + '" data-structure="' + s.id +
      '" role="button" tabindex="0" aria-label="' + s.en + '">' + s.shape + '</g>').join('') +
    '</g></svg>';
}
