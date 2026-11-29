// Doctor -> patient messages. Each one is shown to the patient as a big
// pictogram plus a sign-language video (recorded by a signer, TV-news style).
// kind 'question' gives the patient Yes / No / Don't know buttons;
// kind 'instruction' gives Understood / Not understood.
export const PHRASES = [
  { id: 'q-where', kind: 'question', icon: '📍', en: 'Where does it hurt?', fr: 'Où avez-vous mal ?', ar: 'أين تشعر بالألم؟', action: 'bodymap' },
  { id: 'q-since', kind: 'question', icon: '📅', en: 'Has it been more than 3 days?', fr: 'Est-ce que ça dure depuis plus de 3 jours ?', ar: 'هل مر أكثر من 3 أيام؟' },
  { id: 'q-fever', kind: 'question', icon: '🌡️', en: 'Do you have a fever?', fr: 'Avez-vous de la fièvre ?', ar: 'هل لديك حمى؟' },
  { id: 'q-press', kind: 'question', icon: '👇', en: 'Does it hurt when I press here?', fr: 'Avez-vous mal quand j\'appuie ici ?', ar: 'هل تشعر بالألم عندما أضغط هنا؟' },
  { id: 'q-meds', kind: 'question', icon: '💊', en: 'Are you taking any medicine?', fr: 'Prenez-vous des médicaments ?', ar: 'هل تتناول أي دواء؟' },
  { id: 'q-allergy', kind: 'question', icon: '⚠️', en: 'Are you allergic to a medicine?', fr: 'Êtes-vous allergique à un médicament ?', ar: 'هل لديك حساسية من دواء؟' },
  { id: 'q-eat', kind: 'question', icon: '🍽️', en: 'Did you eat today?', fr: 'Avez-vous mangé aujourd\'hui ?', ar: 'هل أكلت اليوم؟' },
  { id: 'i-mouth', kind: 'instruction', icon: '👄', en: 'Open your mouth.', fr: 'Ouvrez la bouche.', ar: 'افتح فمك.' },
  { id: 'i-breathe', kind: 'instruction', icon: '🌬️', en: 'Breathe in deeply.', fr: 'Respirez profondément.', ar: 'تنفس بعمق.' },
  { id: 'i-lie', kind: 'instruction', icon: '🛏️', en: 'Please lie down.', fr: 'Allongez-vous, s\'il vous plaît.', ar: 'استلقِ من فضلك.' },
  { id: 'i-pill', kind: 'instruction', icon: '💊', en: 'Take 1 pill in the morning and 1 in the evening.', fr: 'Prenez 1 comprimé le matin et 1 le soir.', ar: 'تناول حبة واحدة صباحاً وحبة مساءً.' },
  { id: 'i-water', kind: 'instruction', icon: '💧', en: 'Drink a lot of water.', fr: 'Buvez beaucoup d\'eau.', ar: 'اشرب الكثير من الماء.' },
  { id: 'i-rest', kind: 'instruction', icon: '🏠', en: 'Rest at home for a few days.', fr: 'Reposez-vous à la maison quelques jours.', ar: 'استرح في البيت بضعة أيام.' },
  { id: 'i-back', kind: 'instruction', icon: '🔁', en: 'Come back in 3 days.', fr: 'Revenez dans 3 jours.', ar: 'عد بعد 3 أيام.' },
  { id: 'i-hospital', kind: 'instruction', icon: '🏥', en: 'You need to go to the hospital.', fr: 'Vous devez aller à l\'hôpital.', ar: 'يجب أن تذهب إلى المستشفى.' },
  { id: 'i-calm', kind: 'instruction', icon: '🙂', en: 'Don\'t worry, it is not serious.', fr: 'Ne vous inquiétez pas, ce n\'est pas grave.', ar: 'لا تقلق، الأمر ليس خطيراً.' }
];

export const ANSWERS = {
  question: [
    { id: 'yes', icon: '✓', en: 'Yes', fr: 'Oui', ar: 'نعم' },
    { id: 'no', icon: '✕', en: 'No', fr: 'Non', ar: 'لا' },
    { id: 'unknown', icon: '❓', en: "Don't know", fr: 'Ne sait pas', ar: 'لا يعرف' }],
  instruction: [
    { id: 'ok', icon: '👍', en: 'Understood', fr: 'Compris', ar: 'فهمت' },
    { id: 'repeat', icon: '❓', en: 'Not understood', fr: 'Pas compris', ar: 'لم أفهم' }]
};

// Words that point to a recorded sign when the doctor types a free message.
// Each key is a clip id (a phrase id or a sign concept id from i18n.mjs).
const KEYWORDS = {
  pain: ['pain', 'hurt', 'douleur', 'mal', 'ألم', 'وجع'],
  head: ['head', 'tête', 'tete', 'رأس', 'الرأس'],
  stomach: ['stomach', 'belly', 'ventre', 'estomac', 'بطن', 'البطن'],
  chest: ['chest', 'poitrine', 'صدر', 'الصدر'],
  fever: ['fever', 'fièvre', 'fievre', 'حمى', 'سخانة'],
  cough: ['cough', 'toux', 'tousser', 'سعال', 'كحة'],
  medicine: ['medicine', 'pill', 'médicament', 'medicament', 'comprimé', 'comprime', 'دواء', 'حبة'],
  yes: ['yes', 'oui', 'نعم'],
  no: ['no', 'non', 'لا'],
  'i-water': ['water', 'eau', 'ماء'],
  'i-rest': ['rest', 'repos', 'reposez', 'راحة', 'استرح'],
  'i-hospital': ['hospital', 'hôpital', 'hopital', 'مستشفى'],
  'i-back': ['come back', 'revenez', 'reviens', 'عد'],
  'i-breathe': ['breathe', 'respirez', 'respirer', 'تنفس'],
  'i-mouth': ['mouth', 'bouche', 'فم', 'فمك'],
  'i-lie': ['lie down', 'lie', 'allongez', 'allonger', 'allonge', 'couchez', 'استلق', 'تمدد'],
  'i-calm': ['worry', 'inquiétez', 'inquietez', 'تقلق'],
  'q-eat': ['eat', 'eaten', 'mangé', 'mange', 'manger', 'أكلت'],
  'q-allergy': ['allergic', 'allergy', 'allergique', 'allergie', 'حساسية'],
  'q-press': ['press', 'appuie', 'appuyer', 'أضغط']
};

// Lower-case, drop Arabic diacritics and punctuation (incl. apostrophes and hyphens).
const norm = t => ' ' + t.toLowerCase().normalize('NFKC').replace(/[ً-ْ]/g, '')
  .replace(/[.,!?;:،؟()"'’\-]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const STOP = new Set('the a an you your to in of and is it do are please for at s il vous votre de la le les un une et est pour avez êtes ce si plait plaît من في هل أن'.split(' '));
const words = t => norm(t).trim().split(' ').filter(w => w.length > 1 && !STOP.has(w));

// Free text -> the ready phrase it says, if it is close enough to one
// (in any language). Returns the phrase id or null.
export function matchPhrase(text) {
  const said = new Set(words(text));
  let best = null, bestScore = 0;
  for (const p of PHRASES)
    for (const lang of ['en', 'fr', 'ar']) {
      const w = words(p[lang]);
      if (!w.length) continue;
      // Both sides must overlap: the phrase is mostly said, and what was said is mostly the phrase.
      const hits = w.filter(x => said.has(x)).length;
      const phraseCover = hits / w.length, textCover = said.size ? hits / said.size : 0;
      if (phraseCover < 0.6 || textCover < 0.5) continue;
      const score = phraseCover + textCover;
      if (score > bestScore) { best = p.id; bestScore = score; }
    }
  return best;
}

// Free text -> ordered list of clip ids found in it (sign-by-sign gloss).
export function glossFor(text) {
  const t = norm(text), hits = [];
  for (const [id, words] of Object.entries(KEYWORDS))
    for (const w of words) {
      const at = t.indexOf(' ' + w + ' ');
      if (at >= 0) { hits.push([at, id]); break; }
    }
  return hits.sort((a, b) => a[0] - b[0]).map(h => h[1]);
}
