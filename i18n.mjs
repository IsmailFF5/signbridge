// Words the doctor reads or hears. Patient-facing screens stay pictorial.
export const LANGS = {
  fr: { name: 'Français', speech: 'fr-FR' },
  en: { name: 'English', speech: 'en-US' },
  ar: { name: 'العربية', speech: 'ar-SA' }
};

// Concepts a sign can mean. Built-in heuristics give 'pain' and 'dizzy';
// the others become available once the team records samples for them.
export const CONCEPTS = {
  pain:      { icon: '🤕', en: 'Pain', fr: 'Douleur', ar: 'ألم' },
  dizzy:     { icon: '😵', en: 'Dizziness', fr: 'Vertiges', ar: 'دوخة' },
  nausea:    { icon: '🤮', en: 'Nausea', fr: 'Nausée', ar: 'غثيان' },
  head:      { icon: '🧠', en: 'Head', fr: 'Tête', ar: 'الرأس' },
  stomach:   { icon: '🤢', en: 'Stomach', fr: 'Ventre', ar: 'البطن' },
  chest:     { icon: '💓', en: 'Chest', fr: 'Poitrine', ar: 'الصدر' },
  fever:     { icon: '🌡️', en: 'Fever', fr: 'Fièvre', ar: 'حمى' },
  cough:     { icon: '😷', en: 'Cough', fr: 'Toux', ar: 'سعال' },
  breathing: { icon: '💨', en: 'Difficulty breathing', fr: 'Difficulté à respirer', ar: 'صعوبة في التنفس' },
  medicine:  { icon: '💊', en: 'Medicine', fr: 'Médicament', ar: 'دواء' },
  yes:       { icon: '👍', en: 'Yes', fr: 'Oui', ar: 'نعم' },
  no:        { icon: '👎', en: 'No', fr: 'Non', ar: 'لا' }
};

export const UI = {
  signs:    { en: 'The patient signs: {x}.', fr: 'Le patient signe : {x}.', ar: 'يشير المريض: {x}.' },
  painAt:   { en: 'Pain in the {x}', fr: 'Douleur : {x}', ar: 'ألم في {x}' },
  level:    { en: 'intensity {x} out of 10', fr: 'intensité {x} sur 10', ar: 'الشدة {x} من 10' },
  right:    { en: 'right', fr: 'droit', ar: 'يمين' },
  left:     { en: 'left', fr: 'gauche', ar: 'يسار' }
};

export const fill = (template, value) => template.replace('{x}', value);
