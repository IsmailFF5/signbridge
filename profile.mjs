// Patient information form: every answer is a tap, nothing to type.
const YES_NO = [
  { id: 'yes', icon: '✓', en: 'Yes', fr: 'Oui', ar: 'نعم' },
  { id: 'no', icon: '✕', en: 'No', fr: 'Non', ar: 'لا' },
  { id: 'unknown', icon: '❓', en: "Don't know", fr: 'Ne sait pas', ar: 'لا يعرف' }
];
const NONE = { id: 'none', icon: '🚫', en: 'None', fr: 'Aucune', ar: 'لا يوجد', exclusive: true };
const UNKNOWN = { id: 'unknown', icon: '❓', en: "Don't know", fr: 'Ne sait pas', ar: 'لا يعرف', exclusive: true };
const isChild = p => p.age === '0-12';

export const QUESTIONS = [
  { id: 'sex', gesture: 'me', title: 'Patient is', label: { en: 'Sex', fr: 'Sexe', ar: 'الجنس' }, options: [
    { id: 'male', icon: '♂️', en: 'Male', fr: 'Homme', ar: 'ذكر' },
    { id: 'female', icon: '♀️', en: 'Female', fr: 'Femme', ar: 'أنثى' }] },
  { id: 'age', gesture: 'days', title: 'Age', label: { en: 'Age', fr: 'Âge', ar: 'العمر' }, options: [
    { id: '0-12', icon: '🧒', en: '0–12 years', fr: '0–12 ans', ar: '0–12 سنة' },
    { id: '13-17', icon: '🎒', en: '13–17 years', fr: '13–17 ans', ar: '13–17 سنة' },
    { id: '18-39', icon: '🧑', en: '18–39 years', fr: '18–39 ans', ar: '18–39 سنة' },
    { id: '40-64', icon: '🧔', en: '40–64 years', fr: '40–64 ans', ar: '40–64 سنة' },
    { id: '65+', icon: '🧓', en: '65 years or more', fr: '65 ans ou plus', ar: '65 سنة أو أكثر' }] },
  { id: 'blood', gesture: 'blood', title: 'Blood type', label: { en: 'Blood type', fr: 'Groupe sanguin', ar: 'فصيلة الدم' }, compact: true, options: [
    ...['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'].map(g => ({ id: g, icon: '🩸', en: g, fr: g, ar: g })),
    { id: 'unknown', icon: '❓', en: "Don't know", fr: 'Ne sait pas', ar: 'لا يعرف' }] },
  { id: 'chronic', gesture: 'q-since', multi: true, title: 'Long-term illness', label: { en: 'Chronic diseases', fr: 'Maladies chroniques', ar: 'أمراض مزمنة' }, options: [
    { id: 'diabetes', icon: '🩸', en: 'Diabetes', fr: 'Diabète', ar: 'السكري' },
    { id: 'hypertension', icon: '🩺', en: 'High blood pressure', fr: 'Hypertension', ar: 'ارتفاع ضغط الدم' },
    { id: 'heart', icon: '❤️', en: 'Heart disease', fr: 'Maladie cardiaque', ar: 'مرض القلب' },
    { id: 'asthma', icon: '💨', en: 'Asthma or lung disease', fr: 'Asthme ou maladie pulmonaire', ar: 'الربو أو مرض الرئة' },
    { id: 'kidney', icon: '💧', en: 'Kidney disease', fr: 'Maladie rénale', ar: 'مرض الكلى' },
    { id: 'epilepsy', icon: '⚡', en: 'Epilepsy', fr: 'Épilepsie', ar: 'الصرع' },
    NONE, UNKNOWN] },
  { id: 'allergy', gesture: 'q-allergy', multi: true, title: 'Allergies', label: { en: 'Allergies', fr: 'Allergies', ar: 'الحساسية' }, options: [
    { id: 'medicine', icon: '💊', en: 'Medicines', fr: 'Médicaments', ar: 'أدوية' },
    { id: 'food', icon: '🥜', en: 'Food', fr: 'Aliments', ar: 'أطعمة' },
    { id: 'other', icon: '🌼', en: 'Other', fr: 'Autre', ar: 'أخرى' },
    NONE, UNKNOWN] },
  { id: 'surgery', gesture: 'surgery', title: 'Ever had an operation?', label: { en: 'Past surgery', fr: 'Antécédents chirurgicaux', ar: 'عمليات جراحية سابقة' }, options: YES_NO },
  { id: 'family', gesture: 'family', multi: true, title: 'Illness in the family', label: { en: 'Family history', fr: 'Antécédents familiaux', ar: 'السوابق العائلية' }, options: [
    { id: 'diabetes', icon: '🩸', en: 'Diabetes', fr: 'Diabète', ar: 'السكري' },
    { id: 'hypertension', icon: '🩺', en: 'High blood pressure', fr: 'Hypertension', ar: 'ارتفاع ضغط الدم' },
    { id: 'heart', icon: '❤️', en: 'Heart disease', fr: 'Maladie cardiaque', ar: 'مرض القلب' },
    { id: 'cancer', icon: '🎗️', en: 'Cancer', fr: 'Cancer', ar: 'السرطان' },
    NONE, UNKNOWN] },
  { id: 'meds', gesture: 'q-meds', title: 'Taking medicine now?', label: { en: 'Takes medicine', fr: 'Prend des médicaments', ar: 'يتناول أدوية' }, options: YES_NO },
  { id: 'pregnant', gesture: 'pregnant', title: 'Pregnant?', when: p => p.sex === 'female' && !isChild(p), label: { en: 'Pregnant', fr: 'Enceinte', ar: 'حامل' }, options: YES_NO },
  { id: 'vaccines', gesture: 'vaccine', title: 'Vaccinations up to date?', label: { en: 'Vaccinations up to date', fr: 'Vaccinations à jour', ar: 'التلقيحات محدثة' }, options: YES_NO },
  { id: 'smoke', gesture: 'smoke', title: 'Smokes?', when: p => !isChild(p), label: { en: 'Smoker', fr: 'Fumeur', ar: 'مدخن' }, options: YES_NO }
];

export const visibleQuestions = p => QUESTIONS.filter(q => !q.when || q.when(p));
export const bodyType = p => (isChild(p) ? 'child' : p.sex === 'female' ? 'female' : 'male');
export const isComplete = p => visibleQuestions(p).every(q => q.multi ? p[q.id]?.length : p[q.id]);

const option = (q, id) => q.options.find(o => o.id === id);
const TITLE = { en: 'Medical history', fr: 'Anamnèse', ar: 'السوابق المرضية' };

export function profileText(p, lang) {
  const parts = visibleQuestions(p).map(q => {
    const values = (q.multi ? p[q.id] : [p[q.id]]).map(id => option(q, id)?.[lang]).filter(Boolean);
    if (!values.length) return null; // question not answered: leave it out
    if (q.id === 'age' && p.ageYears != null) values.splice(0, 1, p.ageYears + ' ' + { en: 'years', fr: 'ans', ar: 'سنة' }[lang]);
    return q.label[lang] + (lang === 'fr' ? ' : ' : ': ') + values.join(', ');
  });
  return TITLE[lang] + ' — ' + parts.filter(Boolean).join('. ') + '.';
}
