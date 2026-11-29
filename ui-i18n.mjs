// Interface language: French (default), English, Arabic (right-to-left).
// The screens are written in English in the code; this module translates every
// text on the page as it appears (buttons, titles, notes, placeholders, labels).
// Medical data (body parts, signs, anamnèse answers, ordonnance) already exists
// in the three languages and follows the same choice.

export const UI_LANGS = { fr: 'Français', en: 'English', ar: 'العربية' };

// English text -> [French, Arabic]
const D = {
  // header, tabs, common buttons
  'Murafiqi': ['Murafiqi', 'مرافقي'], 'Menu': ['Menu', 'القائمة'], 'Close menu': ['Fermer le menu', 'إغلاق القائمة'], 'Patient': ['Patient', 'المريض'],
 'Doctor': ['Médecin', 'الطبيب'], '＋ New': ['＋ Nouveau', '＋ جديد'],
  'New consultation': ['Nouvelle consultation', 'استشارة جديدة'], 'Log out': ['Se déconnecter', 'تسجيل الخروج'], 'Screens': ['Écrans', 'الشاشات'],
  'Next': ['Suivant', 'التالي'], 'Back': ['Retour', 'رجوع'], '← Back': ['← Retour', '→ رجوع'], 'Done': ['Terminé', 'تم'], 'Home': ['Accueil', 'الرئيسية'],
  'Skip': ['Passer', 'تخطي'], 'Save': ['Enregistrer', 'حفظ'], 'Open': ['Ouvrir', 'فتح'], 'Send': ['Envoyer', 'إرسال'], 'Continue': ['Continuer', 'متابعة'],
  'Copy': ['Copier', 'نسخ'], 'Copied ✓': ['Copié ✓', 'تم النسخ ✓'], 'Copy failed': ['Échec de la copie', 'فشل النسخ'], 'Record': ['Enregistrer', 'تسجيل'],
  'Redo': ['Refaire', 'إعادة'], 'Delete': ['Supprimer', 'حذف'], 'Play': ['Lire', 'تشغيل'], 'Save file': ['Enregistrer le fichier', 'حفظ الملف'],
  'Yes': ['Oui', 'نعم'], 'No': ['Non', 'لا'], 'Pain': ['Douleur', 'ألم'], 'Language': ['Langue', 'اللغة'],
  // camera
  'Switch camera': ['Changer de caméra', 'تبديل الكاميرا'], 'Stop camera': ['Arrêter la caméra', 'إيقاف الكاميرا'],
  'Use rear camera': ['Caméra arrière', 'الكاميرا الخلفية'], 'Use front camera': ['Caméra avant', 'الكاميرا الأمامية'], 'Opening camera…': ['Ouverture de la caméra…', 'جارٍ فتح الكاميرا…'],
  'Camera unavailable. Allow camera access in the browser settings, or use the body map.': ['Caméra indisponible. Autorisez la caméra dans le navigateur, ou utilisez le corps.', 'الكاميرا غير متاحة. اسمح بالوصول إلى الكاميرا في المتصفح أو استخدم خريطة الجسم.'],
  'Camera needs HTTPS on phones. Open the app through the https:// address.': ['Sur téléphone, la caméra exige HTTPS. Ouvrez l\'adresse https://.', 'الكاميرا على الهاتف تتطلب HTTPS. افتح التطبيق عبر عنوان https://.'],
  'Loading hand tracking…': ['Chargement du suivi des mains…', 'جارٍ تحميل تتبع اليدين…'],
  'Hand detected. Hold the sign in view.': ['Main détectée. Gardez le signe dans le cadre.', 'تم رصد اليد. أبقِ الإشارة داخل الإطار.'],
  'Hand tracking could not load (internet needed the first time). Try again or use the body map.': ['Le suivi des mains n\'a pas pu se charger (internet nécessaire la première fois). Réessayez ou utilisez le corps.', 'تعذر تحميل تتبع اليدين (يلزم الإنترنت في المرة الأولى). أعد المحاولة أو استخدم خريطة الجسم.'],
  'No hands in view': ['Aucune main visible', 'لا توجد يد ظاهرة'], 'Camera is not available.': ['La caméra n\'est pas disponible.', 'الكاميرا غير متاحة.'],
  // login / sign-up / password
  'Welcome to Murafiqi': ['Bienvenue sur Murafiqi', 'مرحباً بك في مرافقي'], 'Log in to continue.': ['Connectez-vous pour continuer.', 'سجّل الدخول للمتابعة.'],
  'Log in with my card': ['Se connecter avec ma carte', 'الدخول ببطاقتي'], 'No reading needed: scan your card, then tap your 3 pictures': ['Sans lecture : scannez votre carte, puis touchez vos 3 images', 'بدون قراءة: امسح بطاقتك ثم المس صورك الثلاث'],
  'or with a username': ['ou avec un nom d\'utilisateur', 'أو باسم المستخدم'], 'Username': ['Nom d\'utilisateur', 'اسم المستخدم'], 'Password': ['Mot de passe', 'كلمة المرور'],
  'Show password': ['Afficher le mot de passe', 'إظهار كلمة المرور'], 'Log in': ['Se connecter', 'دخول'], 'Forgot password?': ['Mot de passe oublié ?', 'نسيت كلمة المرور؟'],
  'No account?': ['Pas de compte ?', 'ليس لديك حساب؟'], 'Create one': ['Créer un compte', 'أنشئ حساباً'], 'Create an account': ['Créer un compte', 'إنشاء حساب'],
  'Choose who you are, then pick a username and password.': ['Choisissez qui vous êtes, puis un nom d\'utilisateur et un mot de passe.', 'اختر من أنت، ثم اسم المستخدم وكلمة المرور.'],
  'Full name': ['Nom complet', 'الاسم الكامل'], 'Password (6+ characters)': ['Mot de passe (6 caractères ou plus)', 'كلمة المرور (6 أحرف على الأقل)'], 'Repeat password': ['Répéter le mot de passe', 'أعد كتابة كلمة المرور'],
  'Create account': ['Créer le compte', 'إنشاء الحساب'], 'Already have an account?': ['Vous avez déjà un compte ?', 'لديك حساب بالفعل؟'],
  'The two passwords are different.': ['Les deux mots de passe sont différents.', 'كلمتا المرور مختلفتان.'], 'Account created ✓': ['Compte créé ✓', 'تم إنشاء الحساب ✓'],
  'Forgot your password?': ['Mot de passe oublié ?', 'هل نسيت كلمة المرور؟'],
  'Enter your username and the recovery code you saved when you created your account.': ['Entrez votre nom d\'utilisateur et le code de récupération reçu à la création du compte.', 'أدخل اسم المستخدم ورمز الاسترجاع الذي حفظته عند إنشاء حسابك.'],
  'Recovery code': ['Code de récupération', 'رمز الاسترجاع'], 'New password (6+ characters)': ['Nouveau mot de passe (6 caractères ou plus)', 'كلمة مرور جديدة (6 أحرف على الأقل)'], 'Repeat new password': ['Répéter le nouveau mot de passe', 'أعد كتابة كلمة المرور الجديدة'],
  'Reset password': ['Réinitialiser', 'إعادة التعيين'], 'No recovery code? Ask the clinic team to create a new account for you.': ['Pas de code ? Demandez à l\'équipe de vous créer un nouveau compte.', 'ليس لديك رمز؟ اطلب من الفريق إنشاء حساب جديد لك.'],
  '← Back to log in': ['← Retour à la connexion', '→ العودة إلى الدخول'], 'Password changed ✓': ['Mot de passe modifié ✓', 'تم تغيير كلمة المرور ✓'],
  'Your old code no longer works. Here is your new one:': ['Votre ancien code ne marche plus. Voici le nouveau :', 'رمزك القديم لم يعد صالحاً. هذا هو الجديد:'],
  'If you forget your password, this code lets you choose a new one. Write it down or take a photo of it.': ['Si vous oubliez votre mot de passe, ce code permet d\'en choisir un nouveau. Notez-le ou prenez-le en photo.', 'إذا نسيت كلمة المرور، يتيح لك هذا الرمز اختيار كلمة جديدة. اكتبه أو التقط له صورة.'],
  'I saved my code — continue': ['J\'ai noté mon code — continuer', 'حفظت الرمز — متابعة'],
  'Hold your Murafiqi card in front of the camera.': ['Placez votre carte Murafiqi devant la caméra.', 'ضع بطاقة مرافقي أمام الكاميرا.'],
  'Type the card code instead (for a helper)': ['Taper le code de la carte (pour un accompagnant)', 'اكتب رمز البطاقة بدلاً من ذلك (للمساعد)'],
  'Code printed under the QR': ['Code imprimé sous le QR', 'الرمز المطبوع تحت رمز QR'], 'This is not a Murafiqi card.': ['Ce n\'est pas une carte Murafiqi.', 'هذه ليست بطاقة مرافقي.'],
  'Point the camera at the card': ['Dirigez la caméra vers la carte', 'وجّه الكاميرا نحو البطاقة'],
  'Your 3 pictures': ['Vos 3 images', 'صورك الثلاث'], 'Tap your secret pictures in the right order.': ['Touchez vos images secrètes dans le bon ordre.', 'المس صورك السرية بالترتيب الصحيح.'],
  '⌫ Undo': ['⌫ Annuler', '⌫ تراجع'], 'Card or pictures not correct.': ['Carte ou images incorrectes.', 'البطاقة أو الصور غير صحيحة.'],
  'Wrong username or password.': ['Nom d\'utilisateur ou mot de passe incorrect.', 'اسم المستخدم أو كلمة المرور غير صحيحة.'], 'Too many tries. Wait one minute.': ['Trop d\'essais. Attendez une minute.', 'محاولات كثيرة. انتظر دقيقة.'],
  'This username is already taken.': ['Ce nom d\'utilisateur est déjà pris.', 'اسم المستخدم هذا مستخدم بالفعل.'], 'Please enter your name.': ['Veuillez entrer votre nom.', 'يرجى إدخال اسمك.'],
  'Username: 3 to 30 letters, numbers, dots or dashes.': ['Nom d\'utilisateur : 3 à 30 lettres, chiffres, points ou tirets.', 'اسم المستخدم: من 3 إلى 30 حرفاً أو رقماً أو نقطة أو شرطة.'],
  'Password: at least 6 characters.': ['Mot de passe : au moins 6 caractères.', 'كلمة المرور: 6 أحرف على الأقل.'], 'Username or recovery code is not correct.': ['Nom d\'utilisateur ou code de récupération incorrect.', 'اسم المستخدم أو رمز الاسترجاع غير صحيح.'],
  // login card
  'My login card 💳': ['Ma carte de connexion 💳', 'بطاقة الدخول 💳'], 'Choose 3 secret pictures. You will tap them to log in, without reading.': ['Choisissez 3 images secrètes. Vous les toucherez pour vous connecter, sans lire.', 'اختر 3 صور سرية. ستلمسها للدخول دون قراءة.'],
  'Again, to be sure': ['Encore une fois, pour être sûr', 'مرة أخرى للتأكد'], 'Tap the same 3 pictures again.': ['Touchez à nouveau les 3 mêmes images.', 'المس الصور الثلاث نفسها مرة أخرى.'],
  'The pictures were different. Try again.': ['Les images étaient différentes. Réessayez.', 'الصور مختلفة. حاول مرة أخرى.'], 'Your card is ready ✓': ['Votre carte est prête ✓', 'بطاقتك جاهزة ✓'],
  'Print it or keep a photo. Your 3 pictures are NOT on the card: remember them.': ['Imprimez-la ou gardez une photo. Vos 3 images ne sont PAS sur la carte : retenez-les.', 'اطبعها أو احتفظ بصورة لها. صورك الثلاث ليست على البطاقة: تذكرها.'],
  'Patient card': ['Carte patient', 'بطاقة المريض'], '🖨️ Print': ['🖨️ Imprimer', '🖨️ طباعة'],
  // demo
  'See how Murafiqi works': ['Découvrez comment fonctionne Murafiqi', 'شاهد كيف يعمل مرافقي'], '▶ Watch the demo': ['▶ Voir la démo', '▶ شاهد العرض'],
  'Skip demo': ['Passer la démo', 'تخطي العرض'], 'Previous': ['Précédent', 'السابق'], 'Pause': ['Pause', 'إيقاف مؤقت'],
  'Your anamnèse': ['Votre anamnèse', 'سوابقك المرضية'], 'First, tap your answers about your health: age, blood type, illnesses, allergies.': ['D\'abord, touchez vos réponses sur votre santé : âge, groupe sanguin, maladies, allergies.', 'أولاً، المس إجاباتك عن صحتك: العمر، فصيلة الدم، الأمراض، الحساسية.'],
  'Show where it hurts': ['Montrer où ça fait mal', 'أظهر مكان الألم'], 'Tap the body, then the exact spot, then how much it hurts.': ['Touchez le corps, puis l\'endroit exact, puis l\'intensité.', 'المس الجسم، ثم المكان بالضبط، ثم شدة الألم.'],
  'Sign to the doctor': ['Signer au médecin', 'أشر إلى الطبيب'], 'Sign in front of the camera. The doctor sees and hears the words.': ['Signez devant la caméra. Le médecin voit et entend les mots.', 'أشر أمام الكاميرا. الطبيب يرى الكلمات ويسمعها.'],
  'The doctor answers': ['Le médecin répond', 'الطبيب يجيب'], 'Each message from the doctor is signed for you, like the interpreter on TV.': ['Chaque message du médecin est signé pour vous, comme l\'interprète à la télé.', 'كل رسالة من الطبيب تُترجم لك بالإشارة، مثل المترجم في التلفاز.'],
  'Reply with one tap': ['Répondez d\'un geste', 'أجب بلمسة واحدة'], 'Yes, No, Understood… your answer goes straight to the doctor.': ['Oui, Non, Compris… votre réponse va directement au médecin.', 'نعم، لا، فهمت… تصل إجابتك مباشرة إلى الطبيب.'],
  'Read the anamnèse': ['Lire l\'anamnèse', 'اقرأ السوابق المرضية'], 'The patient fills their medical history before the consultation. You read it in French, Arabic or English.': ['Le patient remplit ses antécédents avant la consultation. Vous les lisez en français, arabe ou anglais.', 'يملأ المريض سوابقه المرضية قبل الاستشارة. تقرؤها بالفرنسية أو العربية أو الإنجليزية.'],
  'See where it hurts': ['Voir où ça fait mal', 'شاهد مكان الألم'], 'Body map answers arrive in the Doctor tab, down to the ligament, with the pain level.': ['Les réponses du corps arrivent dans l\'onglet Médecin, jusqu\'au ligament, avec l\'intensité.', 'تصل إجابات خريطة الجسم إلى تبويب الطبيب حتى مستوى الرباط مع شدة الألم.'],
  'Understand signs': ['Comprendre les signes', 'فهم الإشارات'], 'Signs the patient makes are recognised and read aloud for you.': ['Les signes du patient sont reconnus et lus à voix haute.', 'تُتعرّف إشارات المريض وتُقرأ لك بصوت عالٍ.'],
  'Talk to the patient': ['Parler au patient', 'تحدث إلى المريض'], 'Tap a question or type a message. The patient sees it signed by a video or the avatar.': ['Touchez une question ou tapez un message. Le patient le voit signé par une vidéo ou l\'avatar.', 'المس سؤالاً أو اكتب رسالة. يراها المريض بالإشارة عبر فيديو أو الشخصية الرمزية.'],
  'Get the answers': ['Recevez les réponses', 'احصل على الإجابات'], 'Yes / No / Understood come back to your log and are read aloud.': ['Oui / Non / Compris reviennent dans votre journal et sont lus à voix haute.', 'نعم / لا / فهمت تعود إلى سجلك وتُقرأ بصوت عالٍ.'],
  // home, steps
  'Your consultation': ['Votre consultation', 'استشارتك'], 'Consultation': ['Consultation', 'الاستشارة'], '1. Anamnèse': ['1. Anamnèse', '1. السوابق المرضية'], '2. Diagnosis': ['2. Diagnostic', '2. التشخيص'],
  'Completed': ['Terminée', 'مكتملة'], 'tap to review': ['toucher pour revoir', 'المس للمراجعة'], 'Medical history: start here': ['Antécédents médicaux : commencez ici', 'السوابق المرضية: ابدأ من هنا'],
  'Show where it hurts · sign to the doctor': ['Montrer où ça fait mal · signer au médecin', 'أظهر مكان الألم · أشر إلى الطبيب'], 'Available after the anamnèse': ['Disponible après l\'anamnèse', 'متاح بعد السوابق المرضية'],
  'Start with your anamnèse (medical history). Each question is shown, signed by the avatar, and answered with a tap or a sign.': ['Commencez par votre anamnèse (antécédents médicaux). Chaque question est affichée, signée par l\'avatar, et vous répondez d\'un toucher ou d\'un signe.', 'ابدأ بسوابقك المرضية. يُعرض كل سؤال وتشير به الشخصية الرمزية، وتجيب بلمسة أو بإشارة.'],
  'Start with the patient\'s anamnèse (medical history). The patient taps or signs the answers.': ['Commencez par l\'anamnèse du patient. Le patient répond d\'un toucher ou d\'un signe.', 'ابدأ بالسوابق المرضية للمريض. يجيب المريض بلمسة أو بإشارة.'],
  'My space': ['Mon espace', 'مساحتي'], 'My medical file': ['Mon dossier médical', 'ملفي الطبي'], 'My signs': ['Mes signes', 'إشاراتي'], 'My companion': ['Mon accompagnant', 'مرافقي'], 'My login card': ['Ma carte de connexion', 'بطاقة الدخول'],
  'Teach signs (team)': ['Apprendre des signes (équipe)', 'تعليم الإشارات (الفريق)'], 'Sign videos (team)': ['Vidéos de signes (équipe)', 'فيديوهات الإشارة (الفريق)'],
  'Me': ['Moi', 'أنا'], 'Alone': ['Seul', 'وحدي'],
  'Diagnosis': ['Diagnostic', 'التشخيص'], 'Step 2 of 2': ['Étape 2 sur 2', 'الخطوة 2 من 2'], 'Tell the doctor what you feel. You can do both, as many times as you need.': ['Dites au médecin ce que vous ressentez. Vous pouvez faire les deux, autant de fois que nécessaire.', 'أخبر الطبيب بما تشعر به. يمكنك فعل الاثنين بقدر ما تحتاج.'],
  'Body, exact spot, how much': ['Corps, endroit exact, intensité', 'الجسم، المكان بالضبط، الشدة'], 'The camera reads your signs': ['La caméra lit vos signes', 'الكاميرا تقرأ إشاراتك'],
  // anamnèse
  'Patient is': ['Le patient est', 'المريض'], 'Age': ['Âge', 'العمر'], 'Blood type': ['Groupe sanguin', 'فصيلة الدم'], 'Long-term illness': ['Maladie chronique', 'مرض مزمن'], 'Allergies': ['Allergies', 'الحساسية'],
  'Ever had an operation?': ['Déjà opéré(e) ?', 'هل أجريت عملية من قبل؟'], 'Illness in the family': ['Maladies dans la famille', 'أمراض في العائلة'], 'Taking medicine now?': ['Prenez-vous des médicaments ?', 'هل تتناول أدوية الآن؟'],
  'Pregnant?': ['Enceinte ?', 'حامل؟'], 'Vaccinations up to date?': ['Vaccins à jour ?', 'هل التلقيحات محدثة؟'], 'Smokes?': ['Fumeur ?', 'هل تدخن؟'],
  'Tap all that apply.': ['Touchez tout ce qui s\'applique.', 'المس كل ما ينطبق.'], '↻ Sign it again': ['↻ Signer à nouveau', '↻ أعد الإشارة'],
  '🤟 Answer with a sign: 👍 yes / 👎 no': ['🤟 Répondre par un signe : 👍 oui / 👎 non', '🤟 أجب بإشارة: 👍 نعم / 👎 لا'],
  '📏 Choose the exact age on a scale (drag or ✋ hand)': ['📏 Choisir l\'âge exact sur une échelle (glisser ou ✋ main)', '📏 اختر العمر بالضبط على مقياس (اسحب أو ✋ باليد)'],
  'Sign YES or NO to the camera…': ['Signez OUI ou NON à la caméra…', 'أشر بنعم أو لا للكاميرا…'], 'companion answering': ['l\'accompagnant répond', 'المرافق يجيب'],
  'Thank you ✓': ['Merci ✓', 'شكراً ✓'], 'The anamnèse is done and sent to the doctor.': ['L\'anamnèse est terminée et envoyée au médecin.', 'اكتملت السوابق المرضية وأُرسلت إلى الطبيب.'],
  'It is saved in your file for next time.': ['Elle est enregistrée dans votre dossier pour la prochaine fois.', 'تم حفظها في ملفك للمرة القادمة.'],
  '(No connection: it will be saved automatically when the connection is back.)': ['(Pas de connexion : elle sera enregistrée automatiquement au retour du réseau.)', '(لا يوجد اتصال: ستُحفظ تلقائياً عند عودة الاتصال.)'],
  'Next step: Diagnosis ▶': ['Étape suivante : Diagnostic ▶', 'الخطوة التالية: التشخيص ◀'], 'Review the anamnèse': ['Revoir l\'anamnèse', 'مراجعة السوابق المرضية'],
  // body map, pain
  'Where does it hurt?': ['Où avez-vous mal ?', 'أين تشعر بالألم؟'], 'Tap where it hurts': ['Touchez là où ça fait mal', 'المس مكان الألم'], 'Front side': ['Face avant', 'من الأمام'], 'Back side': ['Face arrière', 'من الخلف'],
  'Tap the exact spot, or skip': ['Touchez l\'endroit exact, ou passez', 'المس المكان بالضبط أو تخطَّ'], 'Bone': ['Os', 'عظم'], 'Ligament': ['Ligament', 'رباط'], 'Meniscus': ['Ménisque', 'غضروف هلالي'],
  'Not sure / whole area': ['Pas sûr / toute la zone', 'غير متأكد / المنطقة كلها'], 'How much does it hurt?': ['À quel point ça fait mal ?', 'ما مدى شدة الألم؟'], 'Faces': ['Visages', 'وجوه'],
  'Send to doctor': ['Envoyer au médecin', 'أرسل إلى الطبيب'], 'Sent to the doctor ✓': ['Envoyé au médecin ✓', 'أُرسل إلى الطبيب ✓'], 'Another pain': ['Une autre douleur', 'ألم آخر'], 'Back to diagnosis': ['Retour au diagnostic', 'العودة إلى التشخيص'],
  'How much does it hurt? (1 – 10)': ['À quel point ça fait mal ? (1 – 10)', 'ما مدى شدة الألم؟ (1 – 10)'], '✓ Confirm': ['✓ Valider', '✓ تأكيد'], '✋ Use my hand': ['✋ Utiliser ma main', '✋ استخدم يدي'],
  'Drag up / down': ['Glissez vers le haut / bas', 'اسحب لأعلى / لأسفل'], 'or ✋ use your hand': ['ou ✋ utilisez votre main', 'أو ✋ استخدم يدك'], 'Hold still to confirm': ['Restez immobile pour valider', 'اثبت للتأكيد'], 'years': ['ans', 'سنة'],
  // live signing
  'Sign one word at a time. Each recognised sign is sent to the doctor.': ['Un mot à la fois. Chaque signe reconnu est envoyé au médecin.', 'كلمة واحدة في كل مرة. تُرسل كل إشارة معروفة إلى الطبيب.'],
  'Use the body map': ['Utiliser le corps', 'استخدم خريطة الجسم'],
  // doctor -> patient
  'Show on body': ['Montrer sur le corps', 'أظهر على الجسم'], '↻ Replay': ['↻ Revoir', '↻ إعادة'], 'AVATAR': ['AVATAR', 'الشخصية الرمزية'], 'DOCTOR': ['MÉDECIN', 'الطبيب'],
  '↻ Watch again': ['↻ Revoir', '↻ شاهد مرة أخرى'], 'Watch the treatment again': ['Revoir le traitement', 'شاهد العلاج مرة أخرى'], 'Previous step': ['Étape précédente', 'الخطوة السابقة'], 'Repeat this step': ['Répéter cette étape', 'أعد هذه الخطوة'], 'Next step': ['Étape suivante', 'الخطوة التالية'],
  'Understood': ['Compris', 'فهمت'], 'Not understood': ['Pas compris', 'لم أفهم'],
  // teach-back
  'Show me: how do you take it?': ['Montrez-moi : comment le prenez-vous ?', 'أرني: كيف تتناوله؟'], 'Show me: when do you take it?': ['Montrez-moi : quand le prenez-vous ?', 'أرني: متى تتناوله؟'],
  'Tap all the moments, then Check.': ['Touchez tous les moments, puis Vérifier.', 'المس كل الأوقات ثم تحقق.'], 'Check ✓': ['Vérifier ✓', 'تحقق ✓'], 'Well done ✓': ['Bravo ✓', 'أحسنت ✓'],
  'Let\'s watch it again': ['Regardons encore une fois', 'لنشاهده مرة أخرى'], '👍 You know how to take your treatment.': ['👍 Vous savez prendre votre traitement.', '👍 أنت تعرف كيف تتناول علاجك.'],
  '🔁 Some answers were not right. The doctor has been told.': ['🔁 Certaines réponses n\'étaient pas justes. Le médecin est prévenu.', '🔁 بعض الإجابات لم تكن صحيحة. تم إبلاغ الطبيب.'], '▶ Watch again': ['▶ Revoir', '▶ شاهد مرة أخرى'],
  // my signs
  'My signs ✋': ['Mes signes ✋', 'إشاراتي ✋'], '✓ Agreed sign: works without recording': ['✓ Signe commun : fonctionne sans enregistrement', '✓ إشارة متفق عليها: تعمل بدون تسجيل'],
  'Sign it your way, or like the avatar': ['Signez à votre façon, ou comme l\'avatar', 'أشر بطريقتك أو مثل الشخصية الرمزية'], '● Record': ['● Enregistrer', '● تسجيل'], 'Saved ✓': ['Enregistré ✓', 'تم الحفظ ✓'],
  'Hands not visible enough. Try again with more light.': ['Mains pas assez visibles. Réessayez avec plus de lumière.', 'اليدان غير واضحتين. حاول مجدداً بإضاءة أكثر.'],
  // companion
  'My companion 👪': ['Mon accompagnant 👪', 'مرافقي 👪'], 'A companion (family member, friend) can help you during the consultation. You decide. You can also choose to be alone with the doctor at any time.': ['Un accompagnant (famille, ami) peut vous aider pendant la consultation. C\'est vous qui décidez. Vous pouvez aussi choisir d\'être seul avec le médecin à tout moment.', 'يمكن لمرافق (أحد أفراد العائلة أو صديق) مساعدتك أثناء الاستشارة. القرار لك. ويمكنك أيضاً اختيار البقاء وحدك مع الطبيب في أي وقت.'],
  'Companion\'s name (the companion can type it)': ['Nom de l\'accompagnant (il peut le taper)', 'اسم المرافق (يمكن للمرافق كتابته)'], 'Companion name': ['Nom de l\'accompagnant', 'اسم المرافق'], 'Who is it?': ['Qui est-ce ?', 'من هو؟'],
  'Do you agree that this person helps you?': ['Acceptez-vous que cette personne vous aide ?', 'هل توافق على أن يساعدك هذا الشخص؟'], 'Yes, I agree': ['Oui, j\'accepte', 'نعم، أوافق'], 'Remove companion': ['Retirer l\'accompagnant', 'إزالة المرافق'],
  // medical file
  'My medical file 📁': ['Mon dossier médical 📁', 'ملفي الطبي 📁'], '🔓 Share my file with a doctor': ['🔓 Partager mon dossier avec un médecin', '🔓 شارك ملفي مع طبيب'], 'My consultations': ['Mes consultations', 'استشاراتي'],
  'No consultation saved yet. A doctor adds them after you share your file.': ['Aucune consultation pour l\'instant. Un médecin les ajoute après le partage de votre dossier.', 'لا توجد استشارات بعد. يضيفها الطبيب بعد مشاركة ملفك.'], 'Who opened my file': ['Qui a ouvert mon dossier', 'من فتح ملفي'], 'Nobody yet.': ['Personne pour l\'instant.', 'لا أحد بعد.'],
  'Show this to the doctor': ['Montrez ceci au médecin', 'أظهر هذا للطبيب'], '▶ Watch treatment': ['▶ Voir le traitement', '▶ شاهد العلاج'], 'opened the file': ['a ouvert le dossier', 'فتح الملف'], 'added a consultation': ['a ajouté une consultation', 'أضاف استشارة'],
  'Patient file': ['Dossier patient', 'ملف المريض'], 'Ask the patient to tap “Share my file” and show you the code or QR.': ['Demandez au patient de toucher « Partager mon dossier » et de vous montrer le code ou le QR.', 'اطلب من المريض لمس «شارك ملفي» وإظهار الرمز أو رمز QR.'],
  'Patient share code': ['Code de partage du patient', 'رمز مشاركة المريض'], 'Scan QR': ['Scanner le QR', 'امسح رمز QR'], 'No companion': ['Pas d\'accompagnant', 'بدون مرافق'], 'Close file': ['Fermer le dossier', 'إغلاق الملف'],
  'No anamnèse yet.': ['Pas encore d\'anamnèse.', 'لا توجد سوابق مرضية بعد.'], 'First consultation.': ['Première consultation.', 'أول استشارة.'], '💾 Save this consultation to the file': ['💾 Enregistrer cette consultation dans le dossier', '💾 احفظ هذه الاستشارة في الملف'],
  'Nothing to save yet.': ['Rien à enregistrer pour l\'instant.', 'لا شيء للحفظ بعد.'], '✓ Saved to the patient\'s file.': ['✓ Enregistré dans le dossier du patient.', '✓ تم الحفظ في ملف المريض.'],
  '📴 No connection: saved on this phone, will sync automatically.': ['📴 Pas de connexion : enregistré sur ce téléphone, synchronisation automatique.', '📴 لا يوجد اتصال: حُفظ على هذا الهاتف وستتم المزامنة تلقائياً.'],
  'This code is not valid or has expired. Ask the patient for a new one.': ['Ce code n\'est pas valide ou a expiré. Demandez-en un nouveau au patient.', 'هذا الرمز غير صالح أو منتهي. اطلب رمزاً جديداً من المريض.'],
  'The patient has not shared their file with you.': ['Le patient ne vous a pas partagé son dossier.', 'لم يشارك المريض ملفه معك.'],
  // doctor screen
  'The patient sees a pictogram and a sign-language video, like the interpreter on TV news.': ['Le patient voit un pictogramme et une vidéo en langue des signes, comme l\'interprète au journal télévisé.', 'يرى المريض رمزاً مصوراً وفيديو بلغة الإشارة، مثل المترجم في نشرة الأخبار.'],
  'Questions': ['Questions', 'أسئلة'], 'Instructions': ['Consignes', 'تعليمات'], 'Other message': ['Autre message', 'رسالة أخرى'],
  'Ordonnance (treatment)': ['Ordonnance (traitement)', 'الوصفة الطبية (العلاج)'], 'After the diagnosis, add each medicine. The patient then watches the avatar show how and when to take it.': ['Après le diagnostic, ajoutez chaque médicament. Le patient regarde ensuite l\'avatar montrer comment et quand le prendre.', 'بعد التشخيص، أضف كل دواء. ثم يشاهد المريض الشخصية الرمزية تشرح كيف ومتى يتناوله.'],
  'Medicine name (optional)': ['Nom du médicament (facultatif)', 'اسم الدواء (اختياري)'], 'Medicine name': ['Nom du médicament', 'اسم الدواء'], 'How to take it': ['Comment le prendre', 'طريقة التناول'], 'How many each time': ['Combien à chaque prise', 'الكمية في كل مرة'],
  'When (tap all that apply)': ['Quand (touchez tout ce qui s\'applique)', 'متى (المس كل ما ينطبق)'], 'Meals': ['Repas', 'الوجبات'], 'For how long': ['Pendant combien de temps', 'المدة'],
  '＋ Add this medicine': ['＋ Ajouter ce médicament', '＋ أضف هذا الدواء'], '▶ Show the treatment to the patient': ['▶ Montrer le traitement au patient', '▶ اعرض العلاج على المريض'],
  'Read new answers aloud': ['Lire les nouvelles réponses à voix haute', 'اقرأ الإجابات الجديدة بصوت عالٍ'], 'Read the anamnèse aloud (private: off by default)': ['Lire l\'anamnèse à voix haute (privé : désactivé par défaut)', 'اقرأ السوابق المرضية بصوت عالٍ (خاص: معطل افتراضياً)'],
  'Nothing yet. Answers from the patient screen appear here.': ['Rien pour l\'instant. Les réponses du patient apparaissent ici.', 'لا شيء بعد. تظهر إجابات المريض هنا.'], 'Read aloud': ['Lire à voix haute', 'اقرأ بصوت عالٍ'],
  'not read aloud, tap 🔊 to listen': ['non lu à voix haute, touchez 🔊 pour écouter', 'لم يُقرأ بصوت عالٍ، المس 🔊 للاستماع'], 'patient form': ['formulaire patient', 'استمارة المريض'], 'sign': ['signe', 'إشارة'], 'body map': ['carte du corps', 'خريطة الجسم'],
  'to patient': ['au patient', 'إلى المريض'], 'ordonnance': ['ordonnance', 'الوصفة'], 'companion': ['accompagnant', 'المرافق'], 'answered by companion': ['réponse de l\'accompagnant', 'أجاب المرافق'],
  '⚠ Alerts for the doctor': ['⚠ Alertes pour le médecin', '⚠ تنبيهات للطبيب'], '(not a diagnosis)': ['(pas un diagnostic)', '(ليس تشخيصاً)'],
  'No known sign in this message: the patient sees the text only.': ['Aucun signe connu dans ce message : le patient voit seulement le texte.', 'لا توجد إشارة معروفة في هذه الرسالة: يرى المريض النص فقط.'],
  // team screens
  'Teach signs': ['Apprendre des signes', 'تعليم الإشارات'], 'Word': ['Mot', 'الكلمة'], 'strict ↔ loose': ['strict ↔ souple', 'صارم ↔ مرن'], 'Export signs': ['Exporter les signes', 'تصدير الإشارات'], 'Import signs': ['Importer des signes', 'استيراد الإشارات'],
  'Test live': ['Tester en direct', 'تجربة مباشرة'], 'Sign videos': ['Vidéos de signes', 'فيديوهات الإشارة'], 'Length': ['Durée', 'المدة'], 'Sign video recorded': ['Vidéo de signe enregistrée', 'تم تسجيل فيديو الإشارة'], 'No sign video yet': ['Pas encore de vidéo', 'لا يوجد فيديو بعد'],
  'Saved. Press ▶ to check it.': ['Enregistré. Appuyez sur ▶ pour vérifier.', 'تم الحفظ. اضغط ▶ للتحقق.'], '● Recording — sign now': ['● Enregistrement — signez maintenant', '● جارٍ التسجيل — أشر الآن'],
  // guest + two-factor
  '👤 Continue as a guest': ['👤 Continuer en tant qu\'invité', '👤 المتابعة كضيف'], 'First visit, no account: nothing is saved': ['Première visite, sans compte : rien n\'est enregistré', 'زيارة أولى بدون حساب: لا يُحفظ أي شيء'],
  'Guest visit': ['Visite invité', 'زيارة ضيف'], 'Nothing is saved after you leave. Create an account to keep your medical file.': ['Rien n\'est gardé après votre départ. Créez un compte pour garder votre dossier médical.', 'لا يُحفظ شيء بعد مغادرتك. أنشئ حساباً للاحتفاظ بملفك الطبي.'],
  'Create my account': ['Créer mon compte', 'أنشئ حسابي'], 'Guest visit: it is not saved after you leave.': ['Visite invité : elle n\'est pas gardée après votre départ.', 'زيارة ضيف: لا تُحفظ بعد مغادرتك.'],
  'Security (2FA)': ['Sécurité (2FA)', 'الأمان (التحقق بخطوتين)'], 'Security code': ['Code de sécurité', 'رمز الأمان'], 'Confirm': ['Valider', 'تأكيد'],
  'Open your authenticator app and type the 6-digit code shown for Murafiqi.': ['Ouvrez votre application d\'authentification et tapez le code à 6 chiffres affiché pour Murafiqi.', 'افتح تطبيق المصادقة واكتب الرمز المكوّن من 6 أرقام الظاهر لمرافقي.'],
  '6-digit code': ['Code à 6 chiffres', 'رمز من 6 أرقام'], 'Session expired. Log in again.': ['Session expirée. Reconnectez-vous.', 'انتهت الجلسة. سجّل الدخول مجدداً.'],
  'Wrong code. Use the newest code in your authenticator app.': ['Code incorrect. Utilisez le code le plus récent de votre application.', 'رمز خاطئ. استخدم أحدث رمز في تطبيق المصادقة.'], 'Wrong code.': ['Code incorrect.', 'رمز خاطئ.'],
  'Security: two-step login 🔐': ['Sécurité : connexion en deux étapes 🔐', 'الأمان: الدخول بخطوتين 🔐'],
  "For a private file (for example an illness you don't want anyone else to see): after your password or card, Murafiqi also asks for a 6-digit code from an app on your phone. Someone who steals your password or card still cannot open your file.": ['Pour un dossier privé (par exemple une maladie que vous ne voulez montrer à personne) : après le mot de passe ou la carte, Murafiqi demande aussi un code à 6 chiffres venant d\'une application de votre téléphone. Même avec votre mot de passe ou votre carte, personne d\'autre ne peut ouvrir votre dossier.', 'لملف خاص (مثلاً مرض لا تريد أن يعرفه أحد): بعد كلمة المرور أو البطاقة، يطلب مرافقي أيضاً رمزاً من 6 أرقام من تطبيق على هاتفك. حتى من يسرق كلمة مرورك أو بطاقتك لا يستطيع فتح ملفك.'],
  'Two-step login is ON': ['La connexion en deux étapes est ACTIVÉE', 'الدخول بخطوتين مُفعّل'], 'Turn it off': ['La désactiver', 'إيقافه'], 'Turn off': ['Désactiver', 'إيقاف'], 'Turn on': ['Activer', 'تفعيل'],
  'Install a free authenticator app': ['Installez une application d\'authentification gratuite', 'ثبّت تطبيق مصادقة مجانياً'], 'In the app, tap “+” and scan this QR code': ['Dans l\'application, touchez « + » et scannez ce QR code', 'في التطبيق، المس «+» وامسح رمز QR هذا'],
  "Can't scan? Type this key in the app": ['Impossible de scanner ? Tapez cette clé dans l\'application', 'لا يمكنك المسح؟ اكتب هذا المفتاح في التطبيق'], 'Type the 6-digit code the app shows': ['Tapez le code à 6 chiffres affiché par l\'application', 'اكتب الرمز المكوّن من 6 أرقام الذي يظهره التطبيق'],
  'Start the setup again.': ['Recommencez la configuration.', 'أعد الإعداد من البداية.'], 'Wrong code. Check the app shows "Murafiqi" and try the newest code.': ['Code incorrect. Vérifiez que l\'application affiche « Murafiqi » et essayez le code le plus récent.', 'رمز خاطئ. تأكد أن التطبيق يعرض «Murafiqi» وجرّب أحدث رمز.'],
  // database: doctors and patients
  'My doctor': ['Mon médecin', 'طبيبي'], 'Assign automatically (least busy doctor)': ['Attribution automatique (médecin le moins chargé)', 'تعيين تلقائي (الطبيب الأقل انشغالاً)'],
  'No doctor assigned yet': ['Pas encore de médecin attribué', 'لم يُعيَّن طبيب بعد'], 'Change': ['Changer', 'تغيير'], 'Choose': ['Choisir', 'اختيار'],
  'My doctor 🩺': ['Mon médecin 🩺', 'طبيبي 🩺'], 'Your doctor follows your file and can open it without a code.': ['Votre médecin suit votre dossier et peut l\'ouvrir sans code.', 'يتابع طبيبك ملفك ويمكنه فتحه بدون رمز.'],
  'No doctor has an account yet.': ['Aucun médecin n\'a encore de compte.', 'لا يوجد طبيب لديه حساب بعد.'], 'My patients': ['Mes patients', 'مرضاي'],
  'No patient assigned yet. New patients are assigned automatically to the least busy doctor.': ['Aucun patient attribué. Les nouveaux patients sont attribués automatiquement au médecin le moins chargé.', 'لا يوجد مرضى بعد. يُعيَّن المرضى الجدد تلقائياً للطبيب الأقل انشغالاً.'],
  '☁️ Save to the database (all devices)': ['☁️ Enregistrer dans la base (tous les appareils)', '☁️ حفظ في قاعدة البيانات (كل الأجهزة)'],
  '☁️ Saved: every device now uses these signs.': ['☁️ Enregistré : tous les appareils utilisent ces signes.', '☁️ تم الحفظ: كل الأجهزة تستخدم هذه الإشارات الآن.'],
  'Hands were not visible enough. Try again with better light.': ['Les mains n\'étaient pas assez visibles. Réessayez avec une meilleure lumière.', 'اليدان لم تكونا واضحتين. حاول مجدداً بإضاءة أفضل.']
};

// Texts built from pieces: [regex, English, French, Arabic] ($1, $2 = captured parts)
const P = [
  [/^Bienvenue, Guest 👋$/, 'Welcome 👋', 'Bienvenue 👋', 'مرحباً 👋'],
  [/^Bienvenue, (.+)$/, 'Welcome, $1', 'Bienvenue, $1', 'مرحباً، $1'],
  [/^Anamnèse · (\d+) \/ (\d+)$/, 'Medical history · $1 / $2', 'Anamnèse · $1 / $2', 'السوابق المرضية · $1 / $2'],
  [/^LANGUE DES SIGNES$/, 'SIGN LANGUAGE', 'LANGUE DES SIGNES', 'لغة الإشارة'],
  [/^Step (\d+) of (\d+)$/, null, 'Étape $1 sur $2', 'الخطوة $1 من $2'],
  [/^A short demo for patients \(about 25 seconds\)\.$/, null, 'Une courte démo pour les patients (environ 25 secondes).', 'عرض قصير للمرضى (حوالي 25 ثانية).'],
  [/^A short demo for doctors \(about 25 seconds\)\.$/, null, 'Une courte démo pour les médecins (environ 25 secondes).', 'عرض قصير للأطباء (حوالي 25 ثانية).'],
  [/^Where in the (.+)\?$/, null, 'Où exactement : $1 ?', 'أين بالضبط في $1؟'],
  [/^Start with (.+)'s anamnèse\.$/, null, 'Commencez par l\'anamnèse de $1.', 'ابدأ بالسوابق المرضية لـ $1.'],
  [/^Valid (\d+) min$/, null, 'Valable $1 min', 'صالح $1 دقيقة'],
  [/^one use$/, null, 'usage unique', 'استعمال واحد'],
  [/^the doctor can see your file for 24 h$/, null, 'le médecin voit votre dossier pendant 24 h', 'يمكن للطبيب رؤية ملفك لمدة 24 ساعة'],
  [/^History \((\d+)\)$/, null, 'Historique ($1)', 'السجل ($1)'],
  [/^Companion: (.+)$/, null, 'Accompagnant : $1', 'المرافق: $1'],
  [/^(\d+) personal signs$/, null, '$1 signes personnels', '$1 إشارات شخصية'],
  [/^(\d+) samples$/, null, '$1 exemples', '$1 عينات'],
  [/^check (\d+)\/(\d+)$/, null, 'vérification $1/$2', 'تحقق $1/$2'],
  [/^Get ready… (\d)$/, null, 'Préparez-vous… $1', 'استعد… $1'],
  [/^(.+) → sent$/, null, '$1 → envoyé', '$1 → أُرسل'],
  [/^Sent as the ready message: (.+)$/, null, 'Envoyé comme message prêt : $1', 'أُرسل كرسالة جاهزة: $1'],
  [/^Will sign the ready message: (.+)$/, null, 'Signera le message prêt : $1', 'ستتم الإشارة بالرسالة الجاهزة: $1'],
  [/^Signs shown: (.+)$/, null, 'Signes montrés : $1', 'الإشارات المعروضة: $1'],
  [/^Will sign: (.+)$/, null, 'Signera : $1', 'ستتم الإشارة بـ: $1'],
  [/^(\d+) of 3 recorded$/, null, '$1 sur 3 enregistrés', '$1 من 3 مسجلة'],
  [/^(\d+) waiting to sync$/, null, '$1 en attente de synchronisation', '$1 بانتظار المزامنة'],
  [/^Offline$/, null, 'Hors ligne', 'غير متصل'],
  [/^My doctor: Dr (.+)$/, null, 'Mon médecin : Dr $1', 'طبيبي: د. $1'],
  [/^(\d+) consultation\(s\)$/, null, '$1 consultation(s)', '$1 استشارة'],
  [/^(\d+) hands? tracked$/, null, '$1 main(s) suivie(s)', 'تتبع $1 يد'],
  [/^closest: (.+) \(([\d.]+)\)$/, null, 'le plus proche : $1 ($2)', 'الأقرب: $1 ($2)'],
  [/^Pain (\d+) out of 10$/, null, 'Douleur $1 sur 10', 'ألم $1 من 10']
];

let lang = 'fr';
const LEAD = /^([^A-Za-zÀ-ÿ0-9(«]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9).?!»]*)$/;
function core(text) {
  const exact = D[text];
  if (exact) return lang === 'en' ? text : exact[lang === 'fr' ? 0 : 1];
  for (const [re, en, fr, ar] of P) if (re.test(text)) {
    const out = { en: en ?? null, fr, ar }[lang];
    return out == null ? text : text.replace(re, out);
  }
  return null;
}
export function tr(text) {
  if (!text || !/[A-Za-zÀ-ÿ]/.test(text)) return text;
  const trimmed = text.trim();
  const direct = core(trimmed);
  if (direct != null) return text.replace(trimmed, direct);
  const [, pre, mid, post] = LEAD.exec(trimmed);
  const inner = mid && core(mid);
  if (inner != null) return text.replace(trimmed, pre + inner + post);
  const sentences = trimmed.split(/(?<=[.!?)])\s+(?=[A-Z(])/);  // "Sentence one. Sentence two."
  if (sentences.length > 1) {
    const done = sentences.map(x => core(x));
    if (done.some(x => x != null)) return text.replace(trimmed, sentences.map((x, i) => done[i] ?? x).join(' '));
  }
  if (trimmed.includes(' · ')) {
    const parts = trimmed.split(' · ').map(part => { const [, a, m, b] = LEAD.exec(part); const c = m && core(m); return c != null ? a + c + b : part; });
    return text.replace(trimmed, parts.join(' · '));
  }
  return text;
}

// ---- Apply to the page ------------------------------------------------------
const source = new WeakMap();           // node -> original English text
const ATTRS = ['placeholder', 'aria-label', 'title'];
const skip = el => el.closest?.('[data-noi18n], #log, .file-anam, .rec-body, textarea, input, script, style, svg, code');
function translateNode(node) {
  if (node.nodeType === 3) {
    const parent = node.parentElement;
    if (!parent || skip(parent)) return;
    const original = source.has(node) && node.nodeValue === source.get(node).out ? source.get(node).src : node.nodeValue;
    const out = tr(original);
    if (out !== node.nodeValue) node.nodeValue = out;
    source.set(node, { src: original, out });
    return;
  }
  if (node.nodeType !== 1 || skip(node)) return;
  for (const a of ATTRS) if (node.hasAttribute(a)) {
    const key = 'data-i18n-' + a;
    const original = node.getAttribute(key) && node.getAttribute(a) === node.getAttribute(key + '-out') ? node.getAttribute(key) : node.getAttribute(a);
    const out = tr(original);
    node.setAttribute(key, original); node.setAttribute(key + '-out', out);
    if (out !== node.getAttribute(a)) node.setAttribute(a, out);
  }
  for (const child of node.childNodes) translateNode(child);
}
let observer;
export function setUiLang(next) {
  lang = UI_LANGS[next] ? next : 'fr';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  translateNode(document.body);
  if (!observer) {
    observer = new MutationObserver(list => {
      observer.disconnect();
      for (const m of list) {
        if (m.type === 'characterData') translateNode(m.target);
        for (const n of m.addedNodes) translateNode(n);
        if (m.type === 'attributes') translateNode(m.target);
      }
      observe();
    });
    const observe = () => observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    observe();
  }
}
export const uiLang = () => lang;
