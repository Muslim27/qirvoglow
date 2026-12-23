import type { DuaItem, LanguageCode } from '../types';

// Dua titles + meanings in every app language (en/bn live in duas.ts).
type Entry = { title: string; translation: string };
const T: Record<string, Partial<Record<LanguageCode, Entry>>> = {
  m1: {
    ru: { title: 'Сейид аль-Истигфар (главная мольба о прощении)', translation: 'О Аллах, Ты мой Господь, нет божества, достойного поклонения, кроме Тебя. Ты создал меня, и я Твой раб. Я храню Твой завет и обещание, насколько могу. Прибегаю к Тебе от зла того, что я совершил. Признаю Твою милость ко мне и признаю свой грех, прости же меня, ведь никто не прощает грехи, кроме Тебя.' },
    es: { title: 'Sayyid al-Istighfar (súplica principal de perdón)', translation: 'Oh Allah, Tú eres mi Señor; nadie merece ser adorado excepto Tú. Me creaste y soy Tu siervo, y cumplo Tu pacto y promesa en lo que puedo. Me refugio en Ti del mal de lo que hice. Reconozco Tu favor sobre mí y reconozco mi pecado, perdóname, pues nadie perdona los pecados excepto Tú.' },
    ur: { title: 'سید الاستغفار (مغفرت کی سردار دعا)', translation: 'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود برحق نہیں۔ تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں۔ میں اپنی استطاعت کے مطابق تیرے عہد و وعدے پر قائم ہوں۔ میں اپنے کیے ہوئے برے کاموں کے شر سے تیری پناہ چاہتا ہوں۔ مجھ پر تیری نعمت کا اقرار کرتا ہوں اور اپنے گناہ کا بھی اقرار کرتا ہوں، پس مجھے بخش دے، کیونکہ تیرے سوا کوئی گناہ نہیں بخشتا۔' },
    hi: { title: 'सैय्यिदुल इस्तिग़फ़ार (मग़फ़िरत की सरदार दुआ)', translation: 'ऐ अल्लाह! तू मेरा रब है, तेरे सिवा कोई सच्चा माबूद नहीं। तूने मुझे पैदा किया और मैं तेरा बंदा हूँ। मैं अपनी ताक़त भर तेरे अहद और वादे पर क़ायम हूँ। मैंने जो बुरा किया उसके शर से तेरी पनाह चाहता हूँ। मुझ पर तेरी नेमत का इक़रार करता हूँ और अपने गुनाह का भी इक़रार करता हूँ, तो मुझे बख़्श दे, क्योंकि तेरे सिवा कोई गुनाह नहीं बख़्शता।' },
    id: { title: 'Sayyidul Istighfar (penghulu doa ampunan)', translation: 'Ya Allah, Engkau Rabbku, tiada tuhan yang berhak disembah selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku berpegang pada perjanjian dan janji-Mu semampuku. Aku berlindung kepada-Mu dari keburukan perbuatanku. Aku mengakui nikmat-Mu kepadaku dan mengakui dosaku, maka ampunilah aku, karena tiada yang mengampuni dosa selain Engkau.' },
    tr: { title: 'Seyyidü’l-İstiğfar (bağışlanma duasının efendisi)', translation: 'Allah’ım, Sen benim Rabbimsin, Senden başka ibadete layık ilah yoktur. Beni Sen yarattın, ben Senin kulunum. Gücüm yettiğince ahdine ve vaadine bağlıyım. Yaptıklarımın kötülüğünden Sana sığınırım. Bana olan nimetini de günahımı da itiraf ediyorum; beni bağışla, çünkü günahları Senden başka bağışlayan yoktur.' },
    fr: { title: 'Sayyid al-Istighfar (maîtresse demande de pardon)', translation: 'Ô Allah, Tu es mon Seigneur ; nul ne mérite d’être adoré sauf Toi. Tu m’as créé et je suis Ton serviteur, et je tiens à Ton pacte et à Ta promesse autant que je peux. Je cherche refuge auprès de Toi contre le mal de ce que j’ai fait. Je reconnais Ton bienfait sur moi et je reconnais mon péché, pardonne-moi, car nul ne pardonne les péchés sauf Toi.' },
    ms: { title: 'Sayyidul Istighfar (penghulu doa keampunan)', translation: 'Ya Allah, Engkau Tuhanku, tiada tuhan yang berhak disembah melainkan Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku berpegang pada perjanjian dan janji-Mu sedaya upayaku. Aku berlindung kepada-Mu daripada kejahatan perbuatanku. Aku mengakui nikmat-Mu ke atasku dan mengakui dosaku, maka ampunilah aku, kerana tiada yang mengampuni dosa melainkan Engkau.' },
    ar: { title: 'سيد الاستغفار', translation: 'إقرار بأن الله هو الرب وحده، وأنه الخالق ونحن عباده، والثبات على عهده ووعده ما استطعنا، والاستعاذة به من شر ما عملنا، والاعتراف بنعمته وبالذنب، وطلب المغفرة منه وحده.' },
  },
  m2: {
    ru: { title: 'Хвала и просьба о благе утра', translation: 'Мы встретили утро, и вся власть принадлежит Аллаху, и вся хвала Аллаху. Нет божества, достойного поклонения, кроме Аллаха Единого, нет у Него сотоварища; Ему принадлежит власть и хвала, и Он над всякой вещью мощен.' },
    es: { title: 'Alabanza y bien de la mañana', translation: 'Hemos llegado a la mañana y toda la soberanía pertenece a Allah, y toda alabanza es para Allah. Nadie merece ser adorado excepto Allah, Único, sin socio; Suya es la soberanía y la alabanza, y Él es capaz de todas las cosas.' },
    ur: { title: 'صبح کی بھلائی کی دعا', translation: 'ہم نے اور ساری بادشاہت نے اللہ کے لیے صبح کی، اور تمام تعریفیں اللہ کے لیے ہیں۔ اللہ کے سوا کوئی معبود برحق نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں؛ بادشاہت اور تعریف اسی کی ہے اور وہ ہر چیز پر قادر ہے۔' },
    hi: { title: 'सुबह की भलाई की दुआ', translation: 'हमने और सारी बादशाहत ने अल्लाह के लिए सुबह की, और तमाम तारीफ़ अल्लाह के लिए है। अल्लाह के सिवा कोई सच्चा माबूद नहीं, वह अकेला है, उसका कोई शरीक नहीं; बादशाहत और तारीफ़ उसी की है और वह हर चीज़ पर क़ादिर है।' },
    id: { title: 'Pujian dan kebaikan pagi', translation: 'Kami memasuki pagi dan seluruh kerajaan milik Allah, segala puji bagi Allah. Tiada tuhan yang berhak disembah selain Allah Yang Maha Esa, tiada sekutu bagi-Nya; milik-Nya kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.' },
    tr: { title: 'Sabahın hayrını isteme', translation: 'Biz de bütün mülk de Allah için sabaha erdik, hamd Allah’adır. Allah’tan başka ibadete layık ilah yoktur, O birdir, ortağı yoktur; mülk de hamd de O’nundur, O her şeye kadirdir.' },
    fr: { title: 'Louange et bien du matin', translation: 'Nous voici au matin et toute la royauté appartient à Allah, et toute louange est à Allah. Nul ne mérite d’être adoré sauf Allah, l’Unique, sans associé ; à Lui la royauté et la louange, et Il est capable de toute chose.' },
    ms: { title: 'Pujian dan kebaikan pagi', translation: 'Kami memasuki pagi dan seluruh kerajaan milik Allah, segala puji bagi Allah. Tiada tuhan yang berhak disembah melainkan Allah Yang Maha Esa, tiada sekutu bagi-Nya; milik-Nya kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.' },
    ar: { title: 'ثناء الصباح وطلب خيره', translation: 'دخلنا في الصباح ودخل الملك كله لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.' },
  },
  m3: {
    ru: { title: 'Защита именем Аллаха', translation: 'С именем Аллаха, с именем Которого ничто не вредит на земле и на небе, и Он Слышащий, Знающий.' },
    es: { title: 'Protección en el nombre de Allah', translation: 'En el nombre de Allah, con cuyo nombre nada daña en la tierra ni en el cielo, y Él es el que todo lo oye, el que todo lo sabe.' },
    ur: { title: 'اللہ کے نام سے حفاظت', translation: 'اللہ کے نام سے، جس کے نام کے ساتھ زمین و آسمان میں کوئی چیز نقصان نہیں پہنچا سکتی، اور وہ سننے والا، جاننے والا ہے۔' },
    hi: { title: 'अल्लाह के नाम से हिफ़ाज़त', translation: 'अल्लाह के नाम से, जिसके नाम के साथ ज़मीन व आसमान में कोई चीज़ नुक़सान नहीं पहुँचा सकती, और वह सुनने वाला, जानने वाला है।' },
    id: { title: 'Perlindungan dengan nama Allah', translation: 'Dengan nama Allah, yang bersama nama-Nya tidak ada sesuatu pun yang membahayakan di bumi dan di langit, dan Dia Maha Mendengar lagi Maha Mengetahui.' },
    tr: { title: 'Allah’ın adıyla korunma', translation: 'Allah’ın adıyla ki, O’nun adıyla yerde ve gökte hiçbir şey zarar veremez; O işitendir, bilendir.' },
    fr: { title: 'Protection au nom d’Allah', translation: 'Au nom d’Allah, avec le nom duquel rien ne nuit sur terre ni dans le ciel, et Il est l’Audient, l’Omniscient.' },
    ms: { title: 'Perlindungan dengan nama Allah', translation: 'Dengan nama Allah, yang bersama nama-Nya tiada sesuatu pun yang membahayakan di bumi dan di langit, dan Dia Maha Mendengar lagi Maha Mengetahui.' },
    ar: { title: 'الحفظ باسم الله', translation: 'باسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم.' },
  },
  m4: {
    ru: { title: 'Довольство Аллахом, исламом и Мухаммадом ﷺ', translation: 'Я доволен Аллахом как Господом, исламом как религией и Мухаммадом ﷺ как Пророком.' },
    es: { title: 'Complacencia con Allah, el Islam y Muhammad ﷺ', translation: 'Estoy complacido con Allah como mi Señor, con el Islam como mi religión y con Muhammad ﷺ como mi Profeta.' },
    ur: { title: 'رضیت باللہ ربا', translation: 'میں اللہ کو رب، اسلام کو دین اور محمد ﷺ کو نبی مان کر راضی ہوں۔' },
    hi: { title: 'रज़ीतु बिल्लाहि रब्बा', translation: 'मैं अल्लाह को रब, इस्लाम को दीन और मुहम्मद ﷺ को नबी मानकर राज़ी हूँ।' },
    id: { title: 'Rida kepada Allah, Islam dan Muhammad ﷺ', translation: 'Aku rida Allah sebagai Rabbku, Islam sebagai agamaku, dan Muhammad ﷺ sebagai Nabiku.' },
    tr: { title: 'Allah’tan, İslam’dan ve Muhammed ﷺ’den razı olmak', translation: 'Rab olarak Allah’tan, din olarak İslam’dan ve peygamber olarak Muhammed ﷺ’den razıyım.' },
    fr: { title: 'Satisfaction d’Allah, de l’islam et de Muhammad ﷺ', translation: 'Je suis satisfait d’Allah comme Seigneur, de l’islam comme religion et de Muhammad ﷺ comme Prophète.' },
    ms: { title: 'Reda kepada Allah, Islam dan Muhammad ﷺ', translation: 'Aku reda Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad ﷺ sebagai Nabiku.' },
    ar: { title: 'رضيت بالله ربًا', translation: 'رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد صلى الله عليه وسلم نبيًا.' },
  },
  m5: {
    ru: { title: 'Субханаллахи ва бихамдихи', translation: 'Пречист Аллах, и хвала Ему.' },
    es: { title: 'SubhanAllahi wa bihamdihi', translation: 'Gloria a Allah y alabanza a Él.' },
    ur: { title: 'سبحان اللہ وبحمدہ', translation: 'اللہ پاک ہے اور تمام تعریفیں اسی کے لیے ہیں۔' },
    hi: { title: 'सुब्हानल्लाहि व बिहम्दिही', translation: 'अल्लाह पाक है और तमाम तारीफ़ उसी के लिए है।' },
    id: { title: 'Subhanallahi wa bihamdihi', translation: 'Mahasuci Allah dan segala puji bagi-Nya.' },
    tr: { title: 'Sübhanallahi ve bihamdihi', translation: 'Allah’ı hamdiyle tesbih ederim.' },
    fr: { title: 'SubhanAllahi wa bihamdihi', translation: 'Gloire à Allah et louange à Lui.' },
    ms: { title: 'Subhanallahi wa bihamdihi', translation: 'Mahasuci Allah dan segala puji bagi-Nya.' },
    ar: { title: 'سبحان الله وبحمده', translation: 'تنزيه الله عن كل نقص مع حمده والثناء عليه.' },
  },
  e1: {
    ru: { title: 'Вечернее поминание власти Аллаха', translation: 'Мы встретили вечер, и вся власть принадлежит Аллаху, и вся хвала Аллаху. Нет божества, достойного поклонения, кроме Аллаха Единого, нет у Него сотоварища; Ему принадлежит власть и хвала, и Он над всякой вещью мощен.' },
    es: { title: 'Recuerdo vespertino de la soberanía', translation: 'Hemos llegado a la tarde y toda la soberanía pertenece a Allah, y toda alabanza es para Allah. Nadie merece ser adorado excepto Allah, Único, sin socio; Suya es la soberanía y la alabanza, y Él es capaz de todas las cosas.' },
    ur: { title: 'شام کا ذکر و تعریف', translation: 'ہم نے اور ساری بادشاہت نے اللہ کے لیے شام کی، اور تمام تعریفیں اللہ کے لیے ہیں۔ اللہ کے سوا کوئی معبود برحق نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں؛ بادشاہت اور تعریف اسی کی ہے اور وہ ہر چیز پر قادر ہے۔' },
    hi: { title: 'शाम का ज़िक्र व तारीफ़', translation: 'हमने और सारी बादशाहत ने अल्लाह के लिए शाम की, और तमाम तारीफ़ अल्लाह के लिए है। अल्लाह के सिवा कोई सच्चा माबूद नहीं, वह अकेला है, उसका कोई शरीक नहीं; बादशाहत और तारीफ़ उसी की है और वह हर चीज़ पर क़ादिर है।' },
    id: { title: 'Zikir petang tentang kerajaan Allah', translation: 'Kami memasuki petang dan seluruh kerajaan milik Allah, segala puji bagi Allah. Tiada tuhan yang berhak disembah selain Allah Yang Maha Esa, tiada sekutu bagi-Nya; milik-Nya kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.' },
    tr: { title: 'Akşam zikri ve hamd', translation: 'Biz de bütün mülk de Allah için akşama erdik, hamd Allah’adır. Allah’tan başka ibadete layık ilah yoktur, O birdir, ortağı yoktur; mülk de hamd de O’nundur, O her şeye kadirdir.' },
    fr: { title: 'Rappel du soir de la royauté d’Allah', translation: 'Nous voici au soir et toute la royauté appartient à Allah, et toute louange est à Allah. Nul ne mérite d’être adoré sauf Allah, l’Unique, sans associé ; à Lui la royauté et la louange, et Il est capable de toute chose.' },
    ms: { title: 'Zikir petang tentang kerajaan Allah', translation: 'Kami memasuki petang dan seluruh kerajaan milik Allah, segala puji bagi Allah. Tiada tuhan yang berhak disembah melainkan Allah Yang Maha Esa, tiada sekutu bagi-Nya; milik-Nya kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.' },
    ar: { title: 'ذكر المساء والثناء', translation: 'دخلنا في المساء ودخل الملك كله لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.' },
  },
  e2: {
    ru: { title: 'Прибежище в совершенных словах Аллаха', translation: 'Прибегаю к совершенным словам Аллаха от зла того, что Он создал.' },
    es: { title: 'Refugio en las palabras perfectas de Allah', translation: 'Me refugio en las palabras perfectas de Allah del mal de lo que Él ha creado.' },
    ur: { title: 'اللہ کے کامل کلمات کی پناہ', translation: 'میں اللہ کے کامل کلمات کے ذریعے اس کی مخلوق کے شر سے پناہ چاہتا ہوں۔' },
    hi: { title: 'अल्लाह के कामिल कलिमात की पनाह', translation: 'मैं अल्लाह के कामिल कलिमात के ज़रिए उसकी मख़लूक़ के शर से पनाह चाहता हूँ।' },
    id: { title: 'Berlindung dengan kalimat Allah yang sempurna', translation: 'Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari kejahatan makhluk yang Dia ciptakan.' },
    tr: { title: 'Allah’ın tam kelimelerine sığınma', translation: 'Yarattıklarının kötülüğünden Allah’ın tam kelimelerine sığınırım.' },
    fr: { title: 'Refuge dans les paroles parfaites d’Allah', translation: 'Je cherche refuge dans les paroles parfaites d’Allah contre le mal de ce qu’Il a créé.' },
    ms: { title: 'Berlindung dengan kalimah Allah yang sempurna', translation: 'Aku berlindung dengan kalimah-kalimah Allah yang sempurna daripada kejahatan makhluk yang Dia ciptakan.' },
    ar: { title: 'الاستعاذة بكلمات الله التامات', translation: 'أعوذ بكلمات الله التامات من شر ما خلق.' },
  },
  e3: {
    ru: { title: 'Достаточность Аллаха', translation: 'Достаточно мне Аллаха, нет божества, кроме Него; на Него я уповаю, и Он Господь великого Трона.' },
    es: { title: 'Allah me basta', translation: 'Allah me basta; no hay dios excepto Él. En Él confío, y Él es el Señor del Trono inmenso.' },
    ur: { title: 'حسبی اللہ (اللہ ہی کافی ہے)', translation: 'مجھے اللہ ہی کافی ہے، اس کے سوا کوئی معبود نہیں؛ میں اسی پر بھروسا کرتا ہوں اور وہ عرش عظیم کا رب ہے۔' },
    hi: { title: 'हस्बियल्लाह (अल्लाह ही काफ़ी है)', translation: 'मुझे अल्लाह ही काफ़ी है, उसके सिवा कोई माबूद नहीं; मैं उसी पर भरोसा करता हूँ और वह अर्शे-अज़ीम का रब है।' },
    id: { title: 'Hasbiyallah (Allah cukup bagiku)', translation: 'Cukuplah Allah bagiku, tiada tuhan selain Dia; kepada-Nya aku bertawakal, dan Dia Rabb Arsy yang agung.' },
    tr: { title: 'Hasbiyallah (Allah bana yeter)', translation: 'Allah bana yeter, O’ndan başka ilah yoktur; O’na güvendim, O büyük Arş’ın Rabbidir.' },
    fr: { title: 'Allah me suffit', translation: 'Allah me suffit ; nul dieu sauf Lui. En Lui je place ma confiance, et Il est le Seigneur du Trône immense.' },
    ms: { title: 'Hasbiyallah (Allah cukup bagiku)', translation: 'Cukuplah Allah bagiku, tiada tuhan melainkan Dia; kepada-Nya aku bertawakal, dan Dia Tuhan Arasy yang agung.' },
    ar: { title: 'حسبي الله', translation: 'حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم.' },
  },
};

Object.assign(T, {
  w1: {
    ru: { title: 'При пробуждении', translation: 'Вся хвала Аллаху, Который оживил нас после того, как умертвил нас, и к Нему воскрешение.' },
    es: { title: 'Al despertar', translation: 'Toda alabanza es para Allah, que nos dio vida después de habérnosla quitado, y hacia Él es la resurrección.' },
    ur: { title: 'نیند سے اٹھنے کی دعا', translation: 'تمام تعریفیں اس اللہ کے لیے ہیں جس نے ہمیں موت (نیند) کے بعد زندگی دی اور اسی کی طرف لوٹنا ہے۔' },
    hi: { title: 'नींद से उठने की दुआ', translation: 'तमाम तारीफ़ उस अल्लाह के लिए है जिसने हमें मौत (नींद) के बाद ज़िंदगी दी और उसी की तरफ़ लौटना है।' },
    id: { title: 'Doa bangun tidur', translation: 'Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kebangkitan.' },
    tr: { title: 'Uyanınca okunan dua', translation: 'Bizi öldürdükten (uykudan) sonra dirilten Allah’a hamd olsun; dönüş O’nadır.' },
    fr: { title: 'Au réveil', translation: 'Toute louange est à Allah qui nous a rendu la vie après nous l’avoir ôtée, et vers Lui est la résurrection.' },
    ms: { title: 'Doa bangun tidur', translation: 'Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kebangkitan.' },
    ar: { title: 'دعاء الاستيقاظ', translation: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور.' },
  },
  s1: {
    ru: { title: 'Перед сном', translation: 'С Твоим именем, о Аллах, я умираю и живу.' },
    es: { title: 'Antes de dormir', translation: 'En Tu nombre, oh Allah, muero y vivo.' },
    ur: { title: 'سونے سے پہلے کی دعا', translation: 'اے اللہ! تیرے نام سے میں مرتا (سوتا) اور جیتا (جاگتا) ہوں۔' },
    hi: { title: 'सोने से पहले की दुआ', translation: 'ऐ अल्लाह! तेरे नाम से मैं मरता (सोता) और जीता (जागता) हूँ।' },
    id: { title: 'Doa sebelum tidur', translation: 'Dengan nama-Mu ya Allah, aku mati dan aku hidup.' },
    tr: { title: 'Uyumadan önce', translation: 'Allah’ım, Senin adınla ölür ve dirilirim.' },
    fr: { title: 'Avant de dormir', translation: 'En Ton nom, ô Allah, je meurs et je vis.' },
    ms: { title: 'Doa sebelum tidur', translation: 'Dengan nama-Mu ya Allah, aku mati dan aku hidup.' },
    ar: { title: 'دعاء قبل النوم', translation: 'باسمك اللهم أموت وأحيا.' },
  },
  h1: {
    ru: { title: 'Выходя из дома', translation: 'С именем Аллаха, я уповаю на Аллаха, и нет силы и мощи, кроме как с Аллахом.' },
    es: { title: 'Al salir de casa', translation: 'En el nombre de Allah, confío en Allah, y no hay poder ni fuerza excepto con Allah.' },
    ur: { title: 'گھر سے نکلنے کی دعا', translation: 'اللہ کے نام سے، میں نے اللہ پر بھروسا کیا، اور اللہ کے بغیر کوئی طاقت و قوت نہیں۔' },
    hi: { title: 'घर से निकलने की दुआ', translation: 'अल्लाह के नाम से, मैंने अल्लाह पर भरोसा किया, और अल्लाह के बग़ैर कोई ताक़त व क़ुव्वत नहीं।' },
    id: { title: 'Doa keluar rumah', translation: 'Dengan nama Allah, aku bertawakal kepada Allah, tiada daya dan kekuatan kecuali dengan Allah.' },
    tr: { title: 'Evden çıkarken', translation: 'Allah’ın adıyla, Allah’a güvendim; güç ve kuvvet ancak Allah’ladır.' },
    fr: { title: 'En sortant de la maison', translation: 'Au nom d’Allah, je place ma confiance en Allah, et il n’y a de puissance ni de force qu’avec Allah.' },
    ms: { title: 'Doa keluar rumah', translation: 'Dengan nama Allah, aku bertawakal kepada Allah, tiada daya dan kekuatan melainkan dengan Allah.' },
    ar: { title: 'دعاء الخروج من المنزل', translation: 'بسم الله، توكلت على الله، ولا حول ولا قوة إلا بالله.' },
  },
  t1: {
    ru: { title: 'Мольба о путешествии', translation: 'Пречист Тот, Кто подчинил нам это, а мы сами не могли этого; и поистине мы к нашему Господу возвращаемся.' },
    es: { title: 'Súplica de viaje', translation: 'Gloria a Aquel que nos ha sometido esto, y nosotros no podíamos hacerlo; y ciertamente a nuestro Señor regresaremos.' },
    ur: { title: 'سفر کی دعا', translation: 'پاک ہے وہ جس نے اسے ہمارے تابع کر دیا حالانکہ ہم اسے قابو میں لانے والے نہ تھے، اور یقیناً ہم اپنے رب کی طرف لوٹنے والے ہیں۔' },
    hi: { title: 'सफ़र की दुआ', translation: 'पाक है वह जिसने इसे हमारे ताबे कर दिया हालाँकि हम इसे क़ाबू में लाने वाले न थे, और यक़ीनन हम अपने रब की तरफ़ लौटने वाले हैं।' },
    id: { title: 'Doa perjalanan', translation: 'Mahasuci Dzat yang menundukkan ini untuk kami, padahal kami tidak mampu menguasainya, dan sesungguhnya kepada Rabb kami kami akan kembali.' },
    tr: { title: 'Yolculuk duası', translation: 'Bunu bize boyun eğdiren Allah’ı tesbih ederiz; biz buna güç yetiremezdik. Şüphesiz Rabbimize döneceğiz.' },
    fr: { title: 'Invocation de voyage', translation: 'Gloire à Celui qui nous a soumis ceci, alors que nous n’en étions pas capables ; et c’est vers notre Seigneur que nous retournerons.' },
    ms: { title: 'Doa perjalanan', translation: 'Mahasuci Dia yang menundukkan ini untuk kami, padahal kami tidak mampu menguasainya, dan sesungguhnya kepada Tuhan kami kami akan kembali.' },
    ar: { title: 'دعاء السفر', translation: 'سبحان الذي سخر لنا هذا وما كنا له مقرنين، وإنا إلى ربنا لمنقلبون.' },
  },
  f1: {
    ru: { title: 'Благодарность после еды', translation: 'Вся хвала Аллаху, Который накормил меня этим и даровал мне это без моей силы и мощи.' },
    es: { title: 'Gratitud después de comer', translation: 'Toda alabanza es para Allah, que me ha dado de comer esto y me lo ha provisto sin poder ni fuerza de mi parte.' },
    ur: { title: 'کھانے کے بعد شکر کی دعا', translation: 'تمام تعریفیں اللہ کے لیے ہیں جس نے مجھے یہ کھلایا اور میری کسی طاقت و قوت کے بغیر مجھے رزق دیا۔' },
    hi: { title: 'खाने के बाद शुक्र की दुआ', translation: 'तमाम तारीफ़ अल्लाह के लिए है जिसने मुझे यह खिलाया और मेरी किसी ताक़त व क़ुव्वत के बग़ैर मुझे रिज़्क़ दिया।' },
    id: { title: 'Doa syukur setelah makan', translation: 'Segala puji bagi Allah yang telah memberiku makan ini dan merezekikannya kepadaku tanpa daya dan kekuatan dariku.' },
    tr: { title: 'Yemekten sonra şükür', translation: 'Benden hiçbir güç ve kuvvet olmadan bana bunu yediren ve rızık olarak veren Allah’a hamd olsun.' },
    fr: { title: 'Gratitude après le repas', translation: 'Toute louange est à Allah qui m’a nourri de ceci et me l’a accordé sans pouvoir ni force de ma part.' },
    ms: { title: 'Doa syukur selepas makan', translation: 'Segala puji bagi Allah yang telah memberiku makan ini dan merezekikannya kepadaku tanpa daya dan kekuatan daripadaku.' },
    ar: { title: 'دعاء الشكر بعد الطعام', translation: 'الحمد لله الذي أطعمني هذا ورزقنيه من غير حول مني ولا قوة.' },
  },
  ms1: {
    ru: { title: 'Вход в мечеть', translation: 'О Аллах, открой для меня врата Твоей милости.' },
    es: { title: 'Al entrar a la mezquita', translation: 'Oh Allah, ábreme las puertas de Tu misericordia.' },
    ur: { title: 'مسجد میں داخلے کی دعا', translation: 'اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔' },
    hi: { title: 'मस्जिद में दाख़िले की दुआ', translation: 'ऐ अल्लाह! मेरे लिए अपनी रहमत के दरवाज़े खोल दे।' },
    id: { title: 'Doa masuk masjid', translation: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.' },
    tr: { title: 'Mescide girerken', translation: 'Allah’ım, bana rahmetinin kapılarını aç.' },
    fr: { title: 'Entrée à la mosquée', translation: 'Ô Allah, ouvre-moi les portes de Ta miséricorde.' },
    ms: { title: 'Doa masuk masjid', translation: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.' },
    ar: { title: 'دعاء دخول المسجد', translation: 'اللهم افتح لي أبواب رحمتك.' },
  },
  fg1: {
    ru: { title: 'Просьба о прощении', translation: 'Прошу прощения у Аллаха Великого, кроме Которого нет божества, Живого, Поддерживающего, и каюсь перед Ним.' },
    es: { title: 'Pedir perdón', translation: 'Pido perdón a Allah el Inmenso, fuera de Quien no hay dios, el Viviente, el Sustentador, y me arrepiento ante Él.' },
    ur: { title: 'استغفار (مغفرت کی دعا)', translation: 'میں عظیم اللہ سے مغفرت چاہتا ہوں جس کے سوا کوئی معبود نہیں، وہ زندہ و قائم ہے، اور میں اسی کی طرف توبہ کرتا ہوں۔' },
    hi: { title: 'इस्तिग़फ़ार (मग़फ़िरत की दुआ)', translation: 'मैं अज़ीम अल्लाह से मग़फ़िरत चाहता हूँ जिसके सिवा कोई माबूद नहीं, वह ज़िंदा व क़ायम है, और मैं उसी की तरफ़ तौबा करता हूँ।' },
    id: { title: 'Istighfar (memohon ampunan)', translation: 'Aku memohon ampun kepada Allah Yang Mahaagung, yang tiada tuhan selain Dia, Yang Mahahidup lagi Mahaberdiri sendiri, dan aku bertobat kepada-Nya.' },
    tr: { title: 'İstiğfar (bağışlanma dileme)', translation: 'Kendisinden başka ilah olmayan, diri ve her şeyi ayakta tutan Yüce Allah’tan bağışlanma diler, O’na tövbe ederim.' },
    fr: { title: 'Demande de pardon', translation: 'Je demande pardon à Allah l’Immense, en dehors de qui il n’y a pas de dieu, le Vivant, Celui qui subsiste par Lui-même, et je me repens à Lui.' },
    ms: { title: 'Istighfar (memohon keampunan)', translation: 'Aku memohon ampun kepada Allah Yang Mahaagung, yang tiada tuhan melainkan Dia, Yang Mahahidup lagi Mahaberdiri sendiri, dan aku bertaubat kepada-Nya.' },
    ar: { title: 'الاستغفار', translation: 'أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه.' },
  },
  pr1: {
    ru: { title: 'Благополучие тела, слуха и зрения', translation: 'О Аллах, даруй мне благополучие в моём теле. О Аллах, даруй мне благополучие в моём слухе. О Аллах, даруй мне благополучие в моём зрении. Нет божества, достойного поклонения, кроме Тебя.' },
    es: { title: 'Bienestar del cuerpo, oído y vista', translation: 'Oh Allah, concédeme bienestar en mi cuerpo. Oh Allah, concédeme bienestar en mi oído. Oh Allah, concédeme bienestar en mi vista. Nadie merece ser adorado excepto Tú.' },
    ur: { title: 'جسم، سماعت اور بینائی کی عافیت', translation: 'اے اللہ! میرے جسم میں عافیت دے۔ اے اللہ! میری سماعت میں عافیت دے۔ اے اللہ! میری بینائی میں عافیت دے۔ تیرے سوا کوئی معبود برحق نہیں۔' },
    hi: { title: 'जिस्म, समाअत और बीनाई की आफ़ियत', translation: 'ऐ अल्लाह! मेरे जिस्म में आफ़ियत दे। ऐ अल्लाह! मेरी समाअत में आफ़ियत दे। ऐ अल्लाह! मेरी बीनाई में आफ़ियत दे। तेरे सिवा कोई सच्चा माबूद नहीं।' },
    id: { title: 'Kesehatan badan, pendengaran dan penglihatan', translation: 'Ya Allah, sehatkanlah badanku. Ya Allah, sehatkanlah pendengaranku. Ya Allah, sehatkanlah penglihatanku. Tiada tuhan yang berhak disembah selain Engkau.' },
    tr: { title: 'Beden, işitme ve görme sağlığı', translation: 'Allah’ım, bedenime afiyet ver. Allah’ım, işitmeme afiyet ver. Allah’ım, görmeme afiyet ver. Senden başka ibadete layık ilah yoktur.' },
    fr: { title: 'Bien-être du corps, de l’ouïe et de la vue', translation: 'Ô Allah, accorde-moi le bien-être dans mon corps. Ô Allah, accorde-moi le bien-être dans mon ouïe. Ô Allah, accorde-moi le bien-être dans ma vue. Nul ne mérite d’être adoré sauf Toi.' },
    ms: { title: 'Kesihatan badan, pendengaran dan penglihatan', translation: 'Ya Allah, sihatkanlah badanku. Ya Allah, sihatkanlah pendengaranku. Ya Allah, sihatkanlah penglihatanku. Tiada tuhan yang berhak disembah melainkan Engkau.' },
    ar: { title: 'العافية في البدن والسمع والبصر', translation: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت.' },
  },
  gr1: {
    ru: { title: 'Помоги мне поминать и благодарить Тебя', translation: 'О Аллах, помоги мне поминать Тебя, благодарить Тебя и поклоняться Тебе наилучшим образом.' },
    es: { title: 'Ayúdame a recordarte y agradecerte', translation: 'Oh Allah, ayúdame a recordarte, a agradecerte y a adorarte de la mejor manera.' },
    ur: { title: 'ذکر، شکر اور بہترین عبادت کی دعا', translation: 'اے اللہ! اپنے ذکر، اپنے شکر اور اپنی بہترین عبادت پر میری مدد فرما۔' },
    hi: { title: 'ज़िक्र, शुक्र और बेहतरीन इबादत की दुआ', translation: 'ऐ अल्लाह! अपने ज़िक्र, अपने शुक्र और अपनी बेहतरीन इबादत पर मेरी मदद फ़रमा।' },
    id: { title: 'Bantulah aku berzikir dan bersyukur', translation: 'Ya Allah, bantulah aku untuk berzikir kepada-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan sebaik-baiknya.' },
    tr: { title: 'Seni zikretmeme ve şükretmeme yardım et', translation: 'Allah’ım, Seni zikretmem, Sana şükretmem ve Sana en güzel şekilde ibadet etmem için bana yardım et.' },
    fr: { title: 'Aide-moi à Te rappeler et Te remercier', translation: 'Ô Allah, aide-moi à Te rappeler, à Te remercier et à T’adorer de la meilleure manière.' },
    ms: { title: 'Bantulah aku berzikir dan bersyukur', translation: 'Ya Allah, bantulah aku untuk berzikir kepada-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan sebaik-baiknya.' },
    ar: { title: 'دعاء الذكر والشكر وحسن العبادة', translation: 'اللهم أعني على ذكرك وشكرك وحسن عبادتك.' },
  },
});

export function duaTitle(dua: DuaItem, lang: LanguageCode): string {
  if (lang === 'bn') return dua.titleBn;
  return T[dua.id]?.[lang]?.title || dua.titleEn;
}
export function duaTranslation(dua: DuaItem, lang: LanguageCode): string {
  if (lang === 'bn') return dua.translationBn;
  return T[dua.id]?.[lang]?.translation || dua.translationEn;
}
// Search haystack: every language's title/meaning + arabic + transliteration.
export function duaSearchText(dua: DuaItem): string {
  const parts = [dua.titleEn, dua.titleBn, dua.translationEn, dua.translationBn, dua.transliteration, dua.arabic, dua.source];
  for (const e of Object.values(T[dua.id] || {})) if (e) parts.push(e.title, e.translation);
  return parts.join(' ').toLowerCase();
}

export const DUA_CATEGORY_LABELS: Record<string, Partial<Record<LanguageCode, string>>> = {
  morning: { ru: 'Утренние азкары', es: 'Adhkar de la mañana', ur: 'صبح کے اذکار', hi: 'सुबह के अज़कार', id: 'Dzikir Pagi', tr: 'Sabah Zikirleri', fr: 'Adhkar du matin', ms: 'Zikir Pagi', ar: 'أذكار الصباح' },
  evening: { ru: 'Вечерние азкары', es: 'Adhkar de la tarde', ur: 'شام کے اذکار', hi: 'शाम के अज़कार', id: 'Dzikir Petang', tr: 'Akşam Zikirleri', fr: 'Adhkar du soir', ms: 'Zikir Petang', ar: 'أذكار المساء' },
  waking: { ru: 'Пробуждение', es: 'Al despertar', ur: 'نیند سے اٹھنا', hi: 'नींद से उठना', id: 'Bangun Tidur', tr: 'Uyanma', fr: 'Réveil', ms: 'Bangun Tidur', ar: 'الاستيقاظ' },
  sleep: { ru: 'Перед сном', es: 'Antes de dormir', ur: 'سونے سے پہلے', hi: 'सोने से पहले', id: 'Sebelum Tidur', tr: 'Uyumadan Önce', fr: 'Avant de dormir', ms: 'Sebelum Tidur', ar: 'قبل النوم' },
  home: { ru: 'Дом', es: 'Casa', ur: 'گھر', hi: 'घर', id: 'Rumah', tr: 'Ev', fr: 'Maison', ms: 'Rumah', ar: 'المنزل' },
  travel: { ru: 'Путешествие', es: 'Viaje', ur: 'سفر', hi: 'सफ़र', id: 'Perjalanan', tr: 'Yolculuk', fr: 'Voyage', ms: 'Perjalanan', ar: 'السفر' },
  food: { ru: 'Еда и питьё', es: 'Comida y bebida', ur: 'کھانا پینا', hi: 'खाना-पीना', id: 'Makan & Minum', tr: 'Yemek', fr: 'Nourriture', ms: 'Makan & Minum', ar: 'الطعام' },
  mosque: { ru: 'Мечеть', es: 'Mezquita', ur: 'مسجد', hi: 'मस्जिद', id: 'Masjid', tr: 'Mescit', fr: 'Mosquée', ms: 'Masjid', ar: 'المسجد' },
  forgiveness: { ru: 'Прощение', es: 'Perdón', ur: 'مغفرت', hi: 'मग़फ़िरत', id: 'Ampunan', tr: 'Bağışlanma', fr: 'Pardon', ms: 'Keampunan', ar: 'الاستغفار' },
  protection: { ru: 'Защита', es: 'Protección', ur: 'حفاظت', hi: 'हिफ़ाज़त', id: 'Perlindungan', tr: 'Korunma', fr: 'Protection', ms: 'Perlindungan', ar: 'الحفظ' },
  gratitude: { ru: 'Благодарность', es: 'Gratitud', ur: 'شکر', hi: 'शुक्र', id: 'Syukur', tr: 'Şükür', fr: 'Gratitude', ms: 'Syukur', ar: 'الشكر' },
};

export const DUA_UI: Record<string, Partial<Record<LanguageCode, string>>> = {
  all: { en: 'All', bn: 'সব', ru: 'Все', es: 'Todas', ur: 'سب', hi: 'सभी', id: 'Semua', tr: 'Tümü', fr: 'Toutes', ms: 'Semua', ar: 'الكل' },
  listen: { en: 'Listen', bn: 'শুনুন', ru: 'Слушать', es: 'Escuchar', ur: 'سنیں', hi: 'सुनें', id: 'Dengar', tr: 'Dinle', fr: 'Écouter', ms: 'Dengar', ar: 'استمع' },
  stop: { en: 'Stop', bn: 'বন্ধ', ru: 'Стоп', es: 'Detener', ur: 'روکیں', hi: 'रोकें', id: 'Berhenti', tr: 'Durdur', fr: 'Arrêter', ms: 'Berhenti', ar: 'إيقاف' },
  tapCount: { en: 'Tap to count', bn: 'গুনতে ট্যাপ করুন', ru: 'Нажмите для счёта', es: 'Toca para contar', ur: 'گننے کے لیے دبائیں', hi: 'गिनने के लिए टैप करें', id: 'Ketuk untuk menghitung', tr: 'Saymak için dokun', fr: 'Touchez pour compter', ms: 'Ketik untuk mengira', ar: 'اضغط للعد' },
  completed: { en: 'Completed', bn: 'সম্পন্ন', ru: 'Завершено', es: 'Completado', ur: 'مکمل', hi: 'मुकम्मल', id: 'Selesai', tr: 'Tamamlandı', fr: 'Terminé', ms: 'Selesai', ar: 'اكتمل' },
  favorite: { en: 'Favorite', bn: 'প্রিয়', ru: 'Избранное', es: 'Favorito', ur: 'پسندیدہ', hi: 'पसंदीदा', id: 'Favorit', tr: 'Favori', fr: 'Favori', ms: 'Kegemaran', ar: 'المفضلة' },
  copy: { en: 'Copy', bn: 'কপি', ru: 'Копировать', es: 'Copiar', ur: 'نقل کریں', hi: 'कॉपी', id: 'Salin', tr: 'Kopyala', fr: 'Copier', ms: 'Salin', ar: 'نسخ' },
};
export function duaUi(key: string, lang: LanguageCode): string {
  return DUA_UI[key]?.[lang] || DUA_UI[key]?.en || key;
}
