// Ordonnance (treatment plan): what the doctor prescribes, and the step-by-step
// visual demo the patient watches (doll gestures + pictogram panels).

export const FORMS = {
  swallow:  { icon: '💊', how: 'take-swallow', unit: { en: 'tablet(s)', fr: 'comprimé(s)', ar: 'قرص' },
              en: 'swallow with water', fr: 'à avaler avec de l\'eau', ar: 'يبلع مع الماء' },
  dissolve: { icon: '🥤', how: 'take-dissolve', unit: { en: 'tablet(s)', fr: 'comprimé(s)', ar: 'قرص' }, dont: 'dont-swallow',
              en: 'dissolve in water, then drink', fr: 'à dissoudre dans l\'eau, puis boire', ar: 'يذاب في الماء ثم يشرب',
              dontText: { en: 'Do NOT swallow the tablet whole', fr: 'Ne PAS avaler le comprimé entier', ar: 'لا تبلع القرص كاملاً' } },
  chew:     { icon: '😬', how: 'take-chew', unit: { en: 'tablet(s)', fr: 'comprimé(s)', ar: 'قرص' },
              en: 'chew, then swallow', fr: 'à croquer, puis avaler', ar: 'يمضغ ثم يبلع' },
  syrup:    { icon: '🥄', how: 'take-syrup', unit: { en: 'spoon(s)', fr: 'cuillère(s)', ar: 'ملعقة' },
              en: 'syrup with a spoon', fr: 'sirop à la cuillère', ar: 'شراب بالملعقة' },
  drops:    { icon: '💧', how: 'take-drops', unit: { en: 'drop(s) in each eye', fr: 'goutte(s) dans chaque œil', ar: 'قطرة في كل عين' },
              en: 'eye drops', fr: 'collyre (gouttes)', ar: 'قطرات للعين' },
  cream:    { icon: '🧴', how: 'take-cream', unit: { en: 'application(s)', fr: 'application(s)', ar: 'دهن' },
              en: 'cream on the skin', fr: 'crème sur la peau', ar: 'كريم على الجلد' },
  inhaler:  { icon: '🌬️', how: 'take-inhaler', unit: { en: 'puff(s)', fr: 'bouffée(s)', ar: 'بخة' },
              en: 'inhaler', fr: 'inhalateur', ar: 'بخاخ' }
};
export const DOSES = ['½', '1', '2', '3'];
export const TIMES = {
  morning: { icon: '🌅', gesture: 'wake', en: 'in the morning', fr: 'le matin', ar: 'صباحاً', short: { en: 'Morning', fr: 'Matin', ar: 'صباح' } },
  noon:    { icon: '☀️', gesture: 'noon', en: 'at noon', fr: 'à midi', ar: 'ظهراً', short: { en: 'Noon', fr: 'Midi', ar: 'ظهر' } },
  evening: { icon: '🌇', gesture: 'evening', en: 'in the evening', fr: 'le soir', ar: 'مساءً', short: { en: 'Evening', fr: 'Soir', ar: 'مساء' } },
  night:   { icon: '🌙', gesture: 'sleep', en: 'at bedtime', fr: 'au coucher', ar: 'قبل النوم', short: { en: 'Night', fr: 'Nuit', ar: 'ليل' } }
};
export const FOOD = {
  after:  { icon: '🍽️→💊', en: 'after the meal', fr: 'après le repas', ar: 'بعد الأكل' },
  before: { icon: '💊→🍽️', en: 'before the meal', fr: 'avant le repas', ar: 'قبل الأكل' },
  any:    { icon: '', en: '', fr: '', ar: '' }
};
export const DAYS = [3, 5, 7, 10, 14, 30, 0]; // 0 = ongoing

const AND = { en: ' and ', fr: ' et ', ar: ' و' };
const join = (list, lang) => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + AND[lang] + list.at(-1);
const daysText = (n, lang) => n ? { en: `for ${n} days`, fr: `pendant ${n} jours`, ar: `لمدة ${n} أيام` }[lang]
  : { en: 'every day, until the doctor says stop', fr: 'tous les jours, jusqu\'à nouvel avis', ar: 'كل يوم حتى يقول الطبيب توقف' }[lang];

// One sentence per medicine, for the doctor's log and the patient caption.
export function medText(m, lang) {
  const f = FORMS[m.form];
  const parts = [`${m.dose} ${f.unit[lang]} — ${f[lang]}`, join(m.times.map(t => TIMES[t][lang]), lang)];
  if (FOOD[m.food][lang]) parts.push(FOOD[m.food][lang]);
  parts.push(daysText(m.days, lang));
  return (m.name ? m.name + (lang === 'fr' ? ' : ' : ': ') : '') + parts.join(lang === 'ar' ? '، ' : ', ') + '.';
}
export const rxTitle = { en: 'Prescription', fr: 'Ordonnance', ar: 'الوصفة الطبية' };

// The patient demo, as a list of steps. Each step: a panel (pictograms), a
// caption, and the doll gestures to play (in order).
export function demoSteps(meds, lang) {
  const steps = [];
  meds.forEach((m, i) => {
    const f = FORMS[m.form];
    const count = Math.max(1, Math.round(Number(m.dose.replace('½', '0.5')) || 1));
    const label = (m.name || f.icon) + (meds.length > 1 ? ` (${i + 1}/${meds.length})` : '');
    steps.push({ kind: 'how', med: m, title: label, caption: `${m.dose} ${f.unit[lang]} — ${f[lang]}`, gestures: Array(count).fill(f.how) });
    for (const t of m.times) {
      const take = Array(count).fill(f.how);
      const dose = m.food === 'after' ? ['eat-meal', ...take] : m.food === 'before' ? [...take, 'eat-meal'] : take;
      // Morning/noon/evening: show the moment, then the dose. Bedtime: the dose, then sleep.
      const gestures = t === 'night' ? [...dose, TIMES[t].gesture] : [TIMES[t].gesture, ...dose];
      steps.push({ kind: 'when', med: m, time: t, title: label, caption: [TIMES[t][lang], `${m.dose} ${f.unit[lang]}`, FOOD[m.food][lang]].filter(Boolean).join(' · '), gestures });
    }
    if (f.dont) steps.push({ kind: 'dont', med: m, title: label, caption: f.dontText[lang], gestures: [f.dont] });
    steps.push({ kind: 'days', med: m, title: label, caption: daysText(m.days, lang), gestures: ['days'] });
  });
  return steps;
}

// Pictogram panel for one step.
export function panelHtml(step) {
  const m = step.med, f = FORMS[m.form];
  const pills = n => `<span class="rx-dose">${f.icon}<b>×${n}</b></span>`;
  if (step.kind === 'how') return `<div class="rx-big">${f.icon}</div>${pills(m.dose)}`;
  if (step.kind === 'when') return `<div class="rx-day">${Object.entries(TIMES).map(([id, t]) =>
      `<div class="rx-slot${id === step.time ? ' on' : m.times.includes(id) ? ' also' : ''}"><span>${t.icon}</span>${m.times.includes(id) ? `<b>${f.icon}×${m.dose}</b>` : '<b>—</b>'}</div>`).join('')}</div>` +
    (m.food !== 'any' ? `<div class="rx-food">${m.food === 'after' ? '🍽️ ➜ ' + f.icon : f.icon + ' ➜ 🍽️'}</div>` : '');
  if (step.kind === 'dont') return `<div class="rx-big rx-no">${f.icon}<i>✕</i></div>`;
  const n = m.days;
  return `<div class="rx-cal">${n ? Array.from({ length: Math.min(n, 30) }, () => '<i></i>').join('') : '<span>♾️</span>'}</div><div class="rx-days">${n ? '📅 ×' + n : '📅 ∞'}</div>`;
}
