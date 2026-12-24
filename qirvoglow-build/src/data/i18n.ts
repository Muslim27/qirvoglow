import { MORE_STRINGS } from './i18nMore';
import type { LanguageCode } from '../types';

export interface LanguageMeta {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  dir: 'ltr' | 'rtl';
  quranComTranslationId: number;
  alQuranEdition: string;
  quranComTafsirId: number;
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', flag: '🇬🇧', name: 'English', nativeName: 'English', dir: 'ltr', quranComTranslationId: 131, alQuranEdition: 'en.sahih', quranComTafsirId: 169 },
  { code: 'bn', flag: '🇧🇩', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', quranComTranslationId: 161, alQuranEdition: 'bn.bengali', quranComTafsirId: 166 },
  { code: 'ru', flag: '🇷🇺', name: 'Russian', nativeName: 'Русский', dir: 'ltr', quranComTranslationId: 79, alQuranEdition: 'ru.kuliev', quranComTafsirId: 170 },
  { code: 'es', flag: '🇪🇸', name: 'Spanish', nativeName: 'Español', dir: 'ltr', quranComTranslationId: 83, alQuranEdition: 'es.cortes', quranComTafsirId: 169 },
  { code: 'ur', flag: '🇵🇰', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', quranComTranslationId: 97, alQuranEdition: 'ur.jalandhry', quranComTafsirId: 160 },
  { code: 'hi', flag: '🇮🇳', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', quranComTranslationId: 122, alQuranEdition: 'hi.hindi', quranComTafsirId: 169 },
  { code: 'id', flag: '🇮🇩', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', quranComTranslationId: 33, alQuranEdition: 'id.indonesian', quranComTafsirId: 169 },
  { code: 'tr', flag: '🇹🇷', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', quranComTranslationId: 77, alQuranEdition: 'tr.diyanet', quranComTafsirId: 169 },
  { code: 'fr', flag: '🇫🇷', name: 'French', nativeName: 'Français', dir: 'ltr', quranComTranslationId: 31, alQuranEdition: 'fr.hamidullah', quranComTafsirId: 169 },
  { code: 'ms', flag: '🇲🇾', name: 'Malay', nativeName: 'Bahasa Melayu', dir: 'ltr', quranComTranslationId: 39, alQuranEdition: 'ms.basmeih', quranComTafsirId: 169 },
  { code: 'ar', flag: '🇸🇦', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', quranComTranslationId: 0, alQuranEdition: 'ar.muyassar', quranComTafsirId: 16 },
];

export interface TranslationStrings {
  appTagline: string;
  navHome: string;
  navQuran: string;
  navWorship: string;
  navLibrary: string;
  navSettings: string;
  nextPrayer: string;
  continueReading: string;
  openReader: string;
  skip: string;
  dailyAyah: string;
  nameOfTheDay: string;
  quickFeatures: string;
  surahs: string;
  juz: string;
  bookmarks: string;
  notes: string;
  searchPlaceholder: string;
  noBookmarks: string;
  noNotes: string;
  surahView: string;
  pageView: string;
  translation: string;
  tafsir: string;
  tajweed: string;
  glowFollow: string;
  memorize: string;
  shareCard: string;
  saveBookmark: string;
  bookmarked: string;
  addNote: string;
  save: string;
  cancel: string;
  playSurah: string;
  pause: string;
  repeat: string;
  speed: string;
  reciter: string;
  wordMeaning: string;
  transliteration: string;
  grammarNote: string;
  prayerTimes: string;
  fajrAlarm: string;
  qibla: string;
  dhikrCounter: string;
  namesOfAllah: string;
  morningEveningAdhkar: string;
  hisnulMuslim: string;
  hadith: string;
  hijriCalendar: string;
  ramadanMode: string;
  zakatCalculator: string;
  language: string;
  theme: string;
  themeDark: string;
  themeAmoled: string;
  themeLight: string;
  themeDaylight: string;
  script: string;
  fontSize: string;
  offlineReady: string;
  backupData: string;
  restoreData: string;
  installApp: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  tapToCount: string;
  reset: string;
  target: string;
  quizMode: string;
  readingStreak: string;
  fajrStreak: string;
  gems: string;
  days: string;
  calculate: string;
  zakatDue: string;
  nisabThreshold: string;
  sehriEnds: string;
  iftarTime: string;
  testAlarm: string;
  dismissAlarm: string;
  searchDuas: string;
  favorites: string;
  offlinePackNote: string;
  revealAll: string;
  hideWords: string;
  downloadCard: string;
  copyText: string;
  copied: string;
  loadingSurah: string;
  offlineFallbackNotice: string;
}

const EN: TranslationStrings = {
  appTagline: 'Read the Quran in light.',
  navHome: 'Home',
  navQuran: 'Quran',
  navWorship: 'Worship',
  navLibrary: 'Library',
  navSettings: 'Settings',
  nextPrayer: 'Next Prayer',
  continueReading: 'Continue Reading',
  openReader: 'Read Quran',
  skip: 'Skip',
  dailyAyah: 'Daily Ayah',
  nameOfTheDay: 'Name of the Day',
  quickFeatures: 'Daily Worship',
  surahs: 'Surahs',
  juz: 'Juz',
  bookmarks: 'Bookmarks',
  notes: 'Notes',
  searchPlaceholder: 'Search surahs, ayahs, or meanings…',
  noBookmarks: 'No bookmarks yet. Tap the bookmark icon beside any ayah to save it.',
  noNotes: 'No personal reflections yet. Open any ayah to add a note.',
  surahView: 'Surah',
  pageView: 'Mushaf Page',
  translation: 'Translation',
  tafsir: 'Tafsir',
  tajweed: 'Tajweed',
  glowFollow: 'Word Glow',
  memorize: 'Memorize',
  shareCard: 'Share Card',
  saveBookmark: 'Bookmark',
  bookmarked: 'Saved',
  addNote: 'Note',
  save: 'Save',
  cancel: 'Cancel',
  playSurah: 'Play',
  pause: 'Pause',
  repeat: 'Repeat',
  speed: 'Speed',
  reciter: 'Reciter',
  wordMeaning: 'Meaning',
  transliteration: 'Transliteration',
  grammarNote: 'Grammar Note',
  prayerTimes: 'Prayer Times',
  fajrAlarm: 'Fajr Alarm',
  qibla: 'Qibla',
  dhikrCounter: 'Dhikr',
  namesOfAllah: '99 Names',
  morningEveningAdhkar: 'Adhkar',
  hisnulMuslim: 'Hisnul Muslim',
  hadith: 'Hadith',
  hijriCalendar: 'Hijri Calendar',
  ramadanMode: 'Ramadan',
  zakatCalculator: 'Zakat',
  language: 'Language',
  theme: 'Appearance',
  themeDark: 'Emerald Night',
  themeAmoled: 'AMOLED Black',
  themeLight: 'Mushaf Light',
  themeDaylight: 'Day Light',
  script: 'Arabic Script',
  fontSize: 'Arabic Font Size',
  offlineReady: 'Offline Ready',
  backupData: 'Export Backup',
  restoreData: 'Restore Backup',
  installApp: 'Install App',
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
  tapToCount: 'Tap to count',
  reset: 'Reset',
  target: 'Target',
  quizMode: 'Quiz',
  readingStreak: 'Reading Streak',
  fajrStreak: 'Fajr Streak',
  gems: 'Light Gems',
  days: 'days',
  calculate: 'Calculate',
  zakatDue: 'Zakat Due (2.5%)',
  nisabThreshold: 'Nisab Threshold',
  sehriEnds: 'Sehri Ends',
  iftarTime: 'Iftar',
  testAlarm: 'Test Wake Challenge',
  dismissAlarm: 'Complete Challenge to Dismiss',
  searchDuas: 'Search duas…',
  favorites: 'Favorites',
  offlinePackNote: 'Core surahs work fully offline. Opened surahs are cached automatically on your device.',
  revealAll: 'Reveal All',
  hideWords: 'Hide Words',
  downloadCard: 'Download PNG',
  copyText: 'Copy Ayah',
  copied: 'Copied',
  loadingSurah: 'Loading surah text and translation…',
  offlineFallbackNotice: 'Showing bundled offline edition. Connect to load the full surah and live word timings.',
};

const BN: TranslationStrings = {
  appTagline: 'আলোয় কুরআন পড়ুন।',
  navHome: 'হোম',
  navQuran: 'কুরআন',
  navWorship: 'ইবাদত',
  navLibrary: 'ভাণ্ডার',
  navSettings: 'সেটিংস',
  nextPrayer: 'পরবর্তী নামাজ',
  continueReading: 'পড়া চালিয়ে যান',
  openReader: 'কুরআন পড়ুন',
  skip: 'এড়িয়ে যান',
  dailyAyah: 'আজকের আয়াত',
  nameOfTheDay: 'আজকের আসমাউল হুসনা',
  quickFeatures: 'দৈনন্দিন ইবাদত',
  surahs: 'সূরা',
  juz: 'পারা',
  bookmarks: 'বুকমার্ক',
  notes: 'নোট',
  searchPlaceholder: 'সূরা, আয়াত বা অর্থ খুঁজুন…',
  noBookmarks: 'এখনো কোনো বুকমার্ক নেই। যেকোনো আয়াত সংরক্ষণ করতে বুকমার্ক আইকনে ট্যাপ করুন।',
  noNotes: 'এখনো কোনো ব্যক্তিগত নোট নেই। আয়াত থেকে নোট যোগ করুন।',
  surahView: 'সূরা ভিউ',
  pageView: 'মুসহাফ পেজ',
  translation: 'অনুবাদ',
  tafsir: 'তাফসীর',
  tajweed: 'তাজবীদ',
  glowFollow: 'শব্দ আলো',
  memorize: 'হিফজ মোড',
  shareCard: 'কার্ড শেয়ার',
  saveBookmark: 'বুকমার্ক',
  bookmarked: 'সংরক্ষিত',
  addNote: 'নোট',
  save: 'সংরক্ষণ',
  cancel: 'বাতিল',
  playSurah: 'শুনুন',
  pause: 'বিরতি',
  repeat: 'পুনরাবৃত্তি',
  speed: 'গতি',
  reciter: 'ক্বারী',
  wordMeaning: 'শব্দার্থ',
  transliteration: 'উচ্চারণ',
  grammarNote: 'ব্যাকরণ নোট',
  prayerTimes: 'নামাজের সময়',
  fajrAlarm: 'ফজর অ্যালার্ম',
  qibla: 'কিবলা',
  dhikrCounter: 'তাসবীহ',
  namesOfAllah: '৯৯ নাম',
  morningEveningAdhkar: 'সকাল-সন্ধ্যা আযকার',
  hisnulMuslim: 'হিসনুল মুসলিম',
  hadith: 'হাদীস',
  hijriCalendar: 'হিজরি ক্যালেন্ডার',
  ramadanMode: 'রমজান',
  zakatCalculator: 'যাকাত',
  language: 'ভাষা',
  theme: 'থিম',
  themeDark: 'এমরাল্ড রাত',
  themeAmoled: 'অ্যামোলেড কালো',
  themeLight: 'মুসহাফ আলো',
  themeDaylight: 'ডে লাইট',
  script: 'আরবি স্ক্রিপ্ট',
  fontSize: 'আরবি ফন্ট সাইজ',
  offlineReady: 'অফলাইন প্রস্তুত',
  backupData: 'ব্যাকআপ নিন',
  restoreData: 'রিস্টোর করুন',
  installApp: 'অ্যাপ ইনস্টল',
  fajr: 'ফজর',
  sunrise: 'সূর্যোদয়',
  dhuhr: 'যোহর',
  asr: 'আসর',
  maghrib: 'মাগরিব',
  isha: 'এশা',
  tapToCount: 'গণনা করতে ট্যাপ করুন',
  reset: 'রিসেট',
  target: 'লক্ষ্য',
  quizMode: 'কুইজ',
  readingStreak: 'পাঠের ধারাবাহিকতা',
  fajrStreak: 'ফজরের ধারাবাহিকতা',
  gems: 'লাইট জেমস',
  days: 'দিন',
  calculate: 'হিসাব করুন',
  zakatDue: 'প্রদেয় যাকাত (২.৫%)',
  nisabThreshold: 'নিসাব সীমা',
  sehriEnds: 'সেহরির শেষ',
  iftarTime: 'ইফতার',
  testAlarm: 'অ্যালার্ম চ্যালেঞ্জ পরীক্ষা',
  dismissAlarm: 'বন্ধ করতে চ্যালেঞ্জ সম্পন্ন করুন',
  searchDuas: 'দুআ খুঁজুন…',
  favorites: 'প্রিয়',
  offlinePackNote: 'মূল সূরাগুলো সম্পূর্ণ অফলাইনে চলে। খোলা সূরাগুলো ডিভাইসে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।',
  revealAll: 'সব দেখান',
  hideWords: 'শব্দ লুকান',
  downloadCard: 'PNG ডাউনলোড',
  copyText: 'কপি করুন',
  copied: 'কপি হয়েছে',
  loadingSurah: 'সূরা ও অনুবাদ লোড হচ্ছে…',
  offlineFallbackNotice: 'সংরক্ষিত অফলাইন সংস্করণ দেখানো হচ্ছে। সম্পূর্ণ সূরার জন্য ইন্টারনেটে যুক্ত হোন।',
};

const RU: Partial<TranslationStrings> = {
  surahView:'Сура', pageView:'Страница', transliteration:'Транслитерация', 
  themeDark:'Изумрудная ночь', themeAmoled:'AMOLED чёрный', themeLight:'Свет мусхафа', themeDaylight:'Дневной свет', script:'Арабский шрифт', fontSize:'Размер арабского шрифта', offlineReady:'Готово офлайн', backupData:'Экспорт копии', restoreData:'Восстановить копию', installApp:'Установить приложение', offlinePackNote:'Основные суры работают полностью офлайн. Открытые суры автоматически сохраняются на устройстве.',
  searchDuas: 'Поиск дуа…', favorites: 'Избранное',
  appTagline: 'Читайте Коран в свете.',
  navHome: 'Главная', navQuran: 'Коран', navWorship: 'Поклонение', navLibrary: 'Библиотека', navSettings: 'Настройки',
  nextPrayer: 'Следующий намаз', continueReading: 'Продолжить чтение', openReader: 'Читать Коран', skip: 'Пропустить',
  dailyAyah: 'Аят дня', nameOfTheDay: 'Имя дня', quickFeatures: 'Ежедневное поклонение',
  surahs: 'Суры', juz: 'Джуз', bookmarks: 'Закладки', notes: 'Заметки',
  searchPlaceholder: 'Поиск сур, аятов и смыслов…',
  translation: 'Перевод', tafsir: 'Тафсир', tajweed: 'Таджвид', glowFollow: 'Подсветка слов', memorize: 'Заучивание', shareCard: 'Поделиться',
  prayerTimes: 'Время намаза', fajrAlarm: 'Будильник Фаджр', qibla: 'Кибла', dhikrCounter: 'Зикр', namesOfAllah: '99 имён',
  morningEveningAdhkar: 'Азкары', hisnulMuslim: 'Крепость мусульманина', hadith: 'Хадисы', hijriCalendar: 'Хиджра', ramadanMode: 'Рамадан', zakatCalculator: 'Закят',
  language: 'Язык', theme: 'Тема', fajr: 'Фаджр', sunrise: 'Восход', dhuhr: 'Зухр', asr: 'Аср', maghrib: 'Магриб', isha: 'Иша',
  playSurah: 'Слушать', pause: 'Пауза', repeat: 'Повтор', speed: 'Скорость', reciter: 'Чтец',
  tapToCount: 'Нажмите для счёта', reset: 'Сброс', quizMode: 'Викторина', save: 'Сохранить', cancel: 'Отмена',
};

const ES: Partial<TranslationStrings> = {
  surahView:'Sura', pageView:'Página', transliteration:'Transliteración', 
  themeDark:'Noche esmeralda', themeAmoled:'Negro AMOLED', themeLight:'Luz Mushaf', themeDaylight:'Luz del día', script:'Escritura árabe', fontSize:'Tamaño de fuente árabe', offlineReady:'Listo sin conexión', backupData:'Exportar copia', restoreData:'Restaurar copia', installApp:'Instalar app', offlinePackNote:'Las suras principales funcionan sin conexión. Las suras abiertas se guardan automáticamente en tu dispositivo.',
  searchDuas: 'Buscar duas…', favorites: 'Favoritos',
  appTagline: 'Lee el Corán en la luz.',
  navHome: 'Inicio', navQuran: 'Corán', navWorship: 'Adoración', navLibrary: 'Biblioteca', navSettings: 'Ajustes',
  nextPrayer: 'Próxima oración', continueReading: 'Seguir leyendo', openReader: 'Leer el Corán', skip: 'Saltar',
  dailyAyah: 'Aleya del día', nameOfTheDay: 'Nombre del día', quickFeatures: 'Adoración diaria',
  surahs: 'Suras', juz: 'Yuz', bookmarks: 'Marcadores', notes: 'Notas',
  searchPlaceholder: 'Buscar suras, aleyas o significados…',
  translation: 'Traducción', tafsir: 'Tafsir', tajweed: 'Taywid', glowFollow: 'Brillo de palabra', memorize: 'Memorizar', shareCard: 'Tarjeta',
  prayerTimes: 'Horarios de oración', fajrAlarm: 'Alarma Fajr', qibla: 'Qibla', dhikrCounter: 'Dhikr', namesOfAllah: '99 Nombres',
  morningEveningAdhkar: 'Adhkar', hisnulMuslim: 'Hisnul Muslim', hadith: 'Hadiz', hijriCalendar: 'Calendario Hijri', ramadanMode: 'Ramadán', zakatCalculator: 'Zakat',
  language: 'Idioma', theme: 'Tema', fajr: 'Fajr', sunrise: 'Amanecer', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
  playSurah: 'Reproducir', pause: 'Pausa', repeat: 'Repetir', speed: 'Velocidad', reciter: 'Recitador',
  tapToCount: 'Toca para contar', reset: 'Reiniciar', quizMode: 'Cuestionario', save: 'Guardar', cancel: 'Cancelar',
};

const UR: Partial<TranslationStrings> = {
  surahView:'سورت', pageView:'صفحہ', transliteration:'تلفظ', 
  themeDark:'زمردی رات', themeAmoled:'ایمولیڈ کالا', themeLight:'مصحف روشنی', themeDaylight:'دن کی روشنی', script:'عربی رسم الخط', fontSize:'عربی فونٹ سائز', offlineReady:'آف لائن تیار', backupData:'بیک اپ برآمد کریں', restoreData:'بیک اپ بحال کریں', installApp:'ایپ انسٹال کریں', offlinePackNote:'بنیادی سورتیں مکمل آف لائن چلتی ہیں۔ کھولی گئی سورتیں خودکار طور پر آپ کے آلے میں محفوظ ہو جاتی ہیں۔',
  searchDuas: 'دعائیں تلاش کریں…', favorites: 'پسندیدہ',
  appTagline: 'روشنی میں قرآن پڑھیں۔',
  navHome: 'ہوم', navQuran: 'قرآن', navWorship: 'عبادت', navLibrary: 'لائبریری', navSettings: 'ترتیبات',
  nextPrayer: 'اگلی نماز', continueReading: 'پڑھنا جاری رکھیں', openReader: 'قرآن پڑھیں', skip: 'چھوڑیں',
  dailyAyah: 'آج کی آیت', nameOfTheDay: 'آج کا اسمِ الٰہی', quickFeatures: 'روزانہ عبادات',
  surahs: 'سورتیں', juz: 'پارے', bookmarks: 'بک مارکس', notes: 'نوٹس',
  searchPlaceholder: 'سورت، آیت یا ترجمہ تلاش کریں…',
  translation: 'ترجمہ', tafsir: 'تفسیر', tajweed: 'تجوید', glowFollow: 'لفظی روشنی', memorize: 'حفظ موڈ', shareCard: 'شیئر کارڈ',
  prayerTimes: 'اوقاتِ نماز', fajrAlarm: 'فجر الارم', qibla: 'قبلہ', dhikrCounter: 'تسبیح', namesOfAllah: '۹۹ اسماء',
  morningEveningAdhkar: 'اذکار', hisnulMuslim: 'حصن المسلم', hadith: 'احادیث', hijriCalendar: 'ہجری کیلنڈر', ramadanMode: 'رمضان', zakatCalculator: 'زکوٰۃ',
  language: 'زبان', theme: 'تھیم', fajr: 'فجر', sunrise: 'طلوع', dhuhr: 'ظہر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء',
  playSurah: 'سنیں', pause: 'روکیں', repeat: 'دہرائیں', speed: 'رفتار', reciter: 'قاری',
  tapToCount: 'گننے کے لیے دبائیں', reset: 'ری سیٹ', quizMode: 'کوئز', save: 'محفوظ کریں', cancel: 'منسوخ',
};

const HI: Partial<TranslationStrings> = {
  surahView:'सूरह', pageView:'पृष्ठ', transliteration:'उच्चारण', 
  themeDark:'पन्ना रात', themeAmoled:'AMOLED काला', themeLight:'मुसहफ़ प्रकाश', themeDaylight:'दिन का प्रकाश', script:'अरबी लिपि', fontSize:'अरबी फ़ॉन्ट आकार', offlineReady:'ऑफ़लाइन तैयार', backupData:'बैकअप निर्यात करें', restoreData:'बैकअप बहाल करें', installApp:'ऐप इंस्टॉल करें', offlinePackNote:'मुख्य सूरह पूरी तरह ऑफ़लाइन चलते हैं। खुले सूरह आपके डिवाइस पर अपने आप सहेजे जाते हैं।',
  searchDuas: 'दुआएँ खोजें…', favorites: 'पसंदीदा',
  appTagline: 'रोशनी में क़ुरआन पढ़ें।',
  navHome: 'होम', navQuran: 'क़ुरआन', navWorship: 'इबादत', navLibrary: 'संग्रह', navSettings: 'सेटिंग्स',
  nextPrayer: 'अगली नमाज़', continueReading: 'पढ़ना जारी रखें', openReader: 'क़ुरआन पढ़ें', skip: 'छोड़ें',
  dailyAyah: 'आज की आयत', nameOfTheDay: 'आज का नाम', quickFeatures: 'दैनिक इबादत',
  surahs: 'सूरह', juz: 'पारा', bookmarks: 'बुकमार्क', notes: 'नोट्स',
  searchPlaceholder: 'सूरह, आयत या अर्थ खोजें…',
  translation: 'अनुवाद', tafsir: 'तफ़्सीर', tajweed: 'तजवीद', glowFollow: 'शब्द प्रकाश', memorize: 'हिफ़्ज़', shareCard: 'शेयर कार्ड',
  prayerTimes: 'नमाज़ का समय', fajrAlarm: 'फ़ज्र अलार्म', qibla: 'क़िबला', dhikrCounter: 'ज़िक्र', namesOfAllah: '99 नाम',
  morningEveningAdhkar: 'अज़कार', hisnulMuslim: 'हिस्नुल मुस्लिम', hadith: 'हदीस', hijriCalendar: 'हिजरी कैलेंडर', ramadanMode: 'रमज़ान', zakatCalculator: 'ज़कात',
  language: 'भाषा', theme: 'थीम', fajr: 'फ़ज्र', sunrise: 'सूर्योदय', dhuhr: 'ज़ुहर', asr: 'अस्र', maghrib: 'मग़रिब', isha: 'इशा',
  playSurah: 'सुनें', pause: 'रोकें', repeat: 'दोहराएँ', speed: 'गति', reciter: 'क़ारी',
  tapToCount: 'गिनने के लिए टैप करें', reset: 'रीसेट', quizMode: 'क्विज़', save: 'सहेजें', cancel: 'रद्द करें',
};

const ID: Partial<TranslationStrings> = {
  surahView:'Surah', pageView:'Halaman', transliteration:'Transliterasi', 
  themeDark:'Malam Zamrud', themeAmoled:'Hitam AMOLED', themeLight:'Cahaya Mushaf', themeDaylight:'Cahaya Siang', script:'Tulisan Arab', fontSize:'Ukuran Huruf Arab', offlineReady:'Siap Offline', backupData:'Ekspor Cadangan', restoreData:'Pulihkan Cadangan', installApp:'Instal Aplikasi', offlinePackNote:'Surah utama berfungsi penuh secara offline. Surah yang dibuka tersimpan otomatis di perangkat Anda.',
  searchDuas: 'Cari doa…', favorites: 'Favorit',
  appTagline: 'Baca Al-Quran dalam cahaya.',
  navHome: 'Beranda', navQuran: 'Al-Quran', navWorship: 'Ibadah', navLibrary: 'Pustaka', navSettings: 'Pengaturan',
  nextPrayer: 'Salat Berikutnya', continueReading: 'Lanjutkan Membaca', openReader: 'Baca Quran', skip: 'Lewati',
  dailyAyah: 'Ayat Hari Ini', nameOfTheDay: 'Asmaul Husna', quickFeatures: 'Ibadah Harian',
  surahs: 'Surah', juz: 'Juz', bookmarks: 'Markah', notes: 'Catatan',
  searchPlaceholder: 'Cari surah, ayat, atau arti…',
  translation: 'Terjemahan', tafsir: 'Tafsir', tajweed: 'Tajwid', glowFollow: 'Cahaya Kata', memorize: 'Hafalan', shareCard: 'Kartu',
  prayerTimes: 'Jadwal Salat', fajrAlarm: 'Alarm Subuh', qibla: 'Kiblat', dhikrCounter: 'Dzikir', namesOfAllah: '99 Nama',
  morningEveningAdhkar: 'Dzikir Pagi/Petang', hisnulMuslim: 'Hisnul Muslim', hadith: 'Hadis', hijriCalendar: 'Kalender Hijriah', ramadanMode: 'Ramadan', zakatCalculator: 'Zakat',
  language: 'Bahasa', theme: 'Tema', fajr: 'Subuh', sunrise: 'Terbit', dhuhr: 'Dzuhur', asr: 'Ashar', maghrib: 'Maghrib', isha: 'Isya',
  playSurah: 'Putar', pause: 'Jeda', repeat: 'Ulangi', speed: 'Kecepatan', reciter: 'Qari',
  tapToCount: 'Ketuk untuk menghitung', reset: 'Ulang', quizMode: 'Kuis', save: 'Simpan', cancel: 'Batal',
};

const TR: Partial<TranslationStrings> = {
  surahView:'Sure', pageView:'Sayfa', transliteration:'Okunuş', 
  themeDark:'Zümrüt Gece', themeAmoled:'AMOLED Siyah', themeLight:'Mushaf Işığı', themeDaylight:'Gün Işığı', script:'Arap Yazısı', fontSize:'Arapça Yazı Boyutu', offlineReady:'Çevrimdışı Hazır', backupData:'Yedeği Dışa Aktar', restoreData:'Yedeği Geri Yükle', installApp:'Uygulamayı Kur', offlinePackNote:'Temel sureler tamamen çevrimdışı çalışır. Açılan sureler cihazınızda otomatik saklanır.',
  searchDuas: 'Dua ara…', favorites: 'Favoriler',
  appTagline: 'Kur’an’ı ışıkta oku.',
  navHome: 'Ana Sayfa', navQuran: 'Kur’an', navWorship: 'İbadet', navLibrary: 'Kütüphane', navSettings: 'Ayarlar',
  nextPrayer: 'Sonraki Namaz', continueReading: 'Okumaya Devam Et', openReader: 'Kur’an Oku', skip: 'Atla',
  dailyAyah: 'Günün Ayeti', nameOfTheDay: 'Günün İsmi', quickFeatures: 'Günlük İbadet',
  surahs: 'Sureler', juz: 'Cüz', bookmarks: 'Yer İmleri', notes: 'Notlar',
  searchPlaceholder: 'Sure, ayet veya meal ara…',
  translation: 'Meal', tafsir: 'Tefsir', tajweed: 'Tecvid', glowFollow: 'Kelime Işığı', memorize: 'Ezber', shareCard: 'Paylaş',
  prayerTimes: 'Namaz Vakitleri', fajrAlarm: 'Sabah Alarmı', qibla: 'Kıble', dhikrCounter: 'Zikirmatik', namesOfAllah: '99 İsim',
  morningEveningAdhkar: 'Sabah/Akşam Zikir', hisnulMuslim: 'Hısnul Müslim', hadith: 'Hadis', hijriCalendar: 'Hicri Takvim', ramadanMode: 'Ramazan', zakatCalculator: 'Zekat',
  language: 'Dil', theme: 'Tema', fajr: 'İmsak', sunrise: 'Güneş', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı',
  playSurah: 'Oynat', pause: 'Duraklat', repeat: 'Tekrar', speed: 'Hız', reciter: 'Kari',
  tapToCount: 'Saymak için dokun', reset: 'Sıfırla', quizMode: 'Test', save: 'Kaydet', cancel: 'İptal',
};

const FR: Partial<TranslationStrings> = {
  surahView:'Sourate', pageView:'Page', transliteration:'Translittération', 
  themeDark:'Nuit émeraude', themeAmoled:'Noir AMOLED', themeLight:'Lumière Mushaf', themeDaylight:'Lumière du jour', script:'Écriture arabe', fontSize:'Taille de police arabe', offlineReady:'Prêt hors ligne', backupData:'Exporter la sauvegarde', restoreData:'Restaurer la sauvegarde', installApp:"Installer l'app", offlinePackNote:'Les sourates principales fonctionnent hors ligne. Les sourates ouvertes sont mises en cache automatiquement sur votre appareil.',
  searchDuas: 'Rechercher des duas…', favorites: 'Favoris',
  appTagline: 'Lisez le Coran dans la lumière.',
  navHome: 'Accueil', navQuran: 'Coran', navWorship: 'Adoration', navLibrary: 'Bibliothèque', navSettings: 'Réglages',
  nextPrayer: 'Prochaine prière', continueReading: 'Reprendre la lecture', openReader: 'Lire le Coran', skip: 'Passer',
  dailyAyah: 'Verset du jour', nameOfTheDay: 'Nom du jour', quickFeatures: 'Adoration quotidienne',
  surahs: 'Sourates', juz: 'Juz', bookmarks: 'Favoris', notes: 'Notes',
  searchPlaceholder: 'Rechercher sourates, versets ou sens…',
  translation: 'Traduction', tafsir: 'Tafsir', tajweed: 'Tajwid', glowFollow: 'Mot lumineux', memorize: 'Mémoriser', shareCard: 'Partager',
  prayerTimes: 'Horaires de prière', fajrAlarm: 'Alarme Fajr', qibla: 'Qibla', dhikrCounter: 'Dhikr', namesOfAllah: '99 Noms',
  morningEveningAdhkar: 'Adhkar', hisnulMuslim: 'Citadelle du Musulman', hadith: 'Hadith', hijriCalendar: 'Calendrier Hégirien', ramadanMode: 'Ramadan', zakatCalculator: 'Zakat',
  language: 'Langue', theme: 'Thème', fajr: 'Fajr', sunrise: 'Lever', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
  playSurah: 'Lire', pause: 'Pause', repeat: 'Répéter', speed: 'Vitesse', reciter: 'Récitateur',
  tapToCount: 'Touchez pour compter', reset: 'Réinitialiser', quizMode: 'Quiz', save: 'Enregistrer', cancel: 'Annuler',
};

const MS: Partial<TranslationStrings> = {
  surahView:'Surah', pageView:'Halaman', transliteration:'Transliterasi', 
  themeDark:'Malam Zamrud', themeAmoled:'Hitam AMOLED', themeLight:'Cahaya Mushaf', themeDaylight:'Cahaya Siang', script:'Tulisan Arab', fontSize:'Saiz Huruf Arab', offlineReady:'Sedia Luar Talian', backupData:'Eksport Sandaran', restoreData:'Pulihkan Sandaran', installApp:'Pasang Aplikasi', offlinePackNote:'Surah utama berfungsi sepenuhnya luar talian. Surah yang dibuka disimpan automatik pada peranti anda.',
  searchDuas: 'Cari doa…', favorites: 'Kegemaran',
  appTagline: 'Baca Al-Quran dalam cahaya.',
  navHome: 'Utama', navQuran: 'Al-Quran', navWorship: 'Ibadah', navLibrary: 'Pustaka', navSettings: 'Tetapan',
  nextPrayer: 'Solat Seterusnya', continueReading: 'Sambung Membaca', openReader: 'Baca Quran', skip: 'Langkau',
  dailyAyah: 'Ayat Hari Ini', nameOfTheDay: 'Nama Hari Ini', quickFeatures: 'Ibadah Harian',
  surahs: 'Surah', juz: 'Juzuk', bookmarks: 'Penanda', notes: 'Nota',
  searchPlaceholder: 'Cari surah, ayat atau maksud…',
  translation: 'Terjemahan', tafsir: 'Tafsir', tajweed: 'Tajwid', glowFollow: 'Cahaya Kata', memorize: 'Hafazan', shareCard: 'Kad',
  prayerTimes: 'Waktu Solat', fajrAlarm: 'Penggera Subuh', qibla: 'Kiblat', dhikrCounter: 'Zikir', namesOfAllah: '99 Nama',
  morningEveningAdhkar: 'Zikir Pagi/Petang', hisnulMuslim: 'Hisnul Muslim', hadith: 'Hadis', hijriCalendar: 'Kalendar Hijrah', ramadanMode: 'Ramadan', zakatCalculator: 'Zakat',
  language: 'Bahasa', theme: 'Tema', fajr: 'Subuh', sunrise: 'Syuruk', dhuhr: 'Zohor', asr: 'Asar', maghrib: 'Maghrib', isha: 'Isyak',
  playSurah: 'Main', pause: 'Jeda', repeat: 'Ulang', speed: 'Kelajuan', reciter: 'Qari',
  tapToCount: 'Ketik untuk mengira', reset: 'Set semula', quizMode: 'Kuiz', save: 'Simpan', cancel: 'Batal',
};

const AR: TranslationStrings = {
  appTagline: 'اقرأ القرآن في النور.',
  navHome: 'الرئيسية', navQuran: 'القرآن', navWorship: 'العبادة', navLibrary: 'المكتبة', navSettings: 'الإعدادات',
  nextPrayer: 'الصلاة القادمة', continueReading: 'متابعة القراءة', openReader: 'اقرأ القرآن', skip: 'تخطي',
  dailyAyah: 'آية اليوم', nameOfTheDay: 'اسم اليوم', quickFeatures: 'العبادة اليومية',
  surahs: 'السور', juz: 'الأجزاء', bookmarks: 'العلامات', notes: 'الملاحظات',
  searchPlaceholder: 'ابحث عن سورة أو آية أو معنى…',
  noBookmarks: 'لا علامات بعد. اضغط أيقونة العلامة بجانب أي آية لحفظها.',
  noNotes: 'لا ملاحظات بعد. افتح أي آية لإضافة ملاحظة.',
  surahView: 'السورة', pageView: 'صفحة المصحف', translation: 'الترجمة', tafsir: 'التفسير', tajweed: 'التجويد',
  glowFollow: 'إضاءة الكلمات', memorize: 'الحفظ', shareCard: 'بطاقة مشاركة',
  saveBookmark: 'علامة', bookmarked: 'محفوظة', addNote: 'ملاحظة', save: 'حفظ', cancel: 'إلغاء',
  playSurah: 'تشغيل', pause: 'إيقاف مؤقت', repeat: 'تكرار', speed: 'السرعة', reciter: 'القارئ',
  wordMeaning: 'المعنى', transliteration: 'النطق', grammarNote: 'ملاحظة نحوية',
  prayerTimes: 'أوقات الصلاة', fajrAlarm: 'منبه الفجر', qibla: 'القبلة', dhikrCounter: 'الذكر',
  namesOfAllah: 'أسماء الله الحسنى', morningEveningAdhkar: 'أذكار الصباح والمساء', hisnulMuslim: 'حصن المسلم',
  hadith: 'الحديث', hijriCalendar: 'التقويم الهجري', ramadanMode: 'رمضان', zakatCalculator: 'الزكاة',
  language: 'اللغة', theme: 'المظهر', themeDark: 'ليل زمردي', themeAmoled: 'أسود أموليد', themeLight: 'نور المصحف', themeDaylight: 'ضوء النهار',
  script: 'الخط العربي', fontSize: 'حجم الخط العربي', offlineReady: 'جاهز دون إنترنت',
  backupData: 'تصدير نسخة احتياطية', restoreData: 'استعادة النسخة', installApp: 'تثبيت التطبيق',
  fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
  tapToCount: 'اضغط للعد', reset: 'إعادة', target: 'الهدف', quizMode: 'اختبار',
  readingStreak: 'أيام القراءة المتتالية', fajrStreak: 'أيام الفجر المتتالية', gems: 'جواهر النور', days: 'أيام',
  calculate: 'احسب', zakatDue: 'الزكاة المستحقة (٢.٥٪)', nisabThreshold: 'حد النصاب',
  sehriEnds: 'انتهاء السحور', iftarTime: 'الإفطار', testAlarm: 'تجربة تحدي الاستيقاظ',
  dismissAlarm: 'أكمل التحدي للإيقاف', searchDuas: 'ابحث في الأدعية…', favorites: 'المفضلة',
  offlinePackNote: 'السور الأساسية تعمل دون إنترنت. تُحفظ السور المفتوحة تلقائياً على جهازك.',
  revealAll: 'إظهار الكل', hideWords: 'إخفاء الكلمات', downloadCard: 'تنزيل PNG', copyText: 'نسخ الآية', copied: 'تم النسخ',
  loadingSurah: 'جارٍ تحميل السورة والترجمة…',
  offlineFallbackNotice: 'يُعرض الإصدار المحفوظ دون إنترنت. اتصل بالإنترنت لتحميل السورة كاملة.',
};

const DICTS: Record<LanguageCode, Partial<TranslationStrings>> = {
  en: EN,
  bn: BN,
  ru: RU,
  es: ES,
  ur: UR,
  hi: HI,
  id: ID,
  tr: TR,
  fr: FR,
  ms: MS,
  ar: AR,
};

export function getStrings(lang: LanguageCode): TranslationStrings {
  return { ...EN, ...(DICTS[lang] || {}), ...(MORE_STRINGS[lang] || {}) } as TranslationStrings;
}

export function getLanguageMeta(lang: LanguageCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
}
