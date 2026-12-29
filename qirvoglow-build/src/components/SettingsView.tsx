import React, { useRef, useState } from 'react';
import { T } from '../lib/ui';
import {
  BellRing,
  BookOpen,
  Check,
  Database,
  Download,
  Languages,
  Monitor,
  Moon,
  Palette,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { LANGUAGES, type TranslationStrings } from '../data/i18n';
import { RECITERS } from '../data/surahs';
import { clearSurahCache, getCachedSurahCount } from '../lib/quranApi';
import { usePWAInstall } from '../hooks/usePWA';
import type { AppSettings, LanguageCode, ThemeMode } from '../types';
import { bnDigits } from '../lib/islamicMath';
import { pickThemePatch } from '../lib/themeToggle';
import { QgSelect } from './QgSelect';
import { QgTimePicker } from './QgTimePicker';
import { SetIcon } from './SetIcons';
import { Signature } from './Signature';

/* Settings-page strings in all 11 languages (en/bn wording unchanged from before). */
interface SetStrings {
  heroSub: string; noAccount: string; noAds: string; onDevice: string; installIOS: string;
  readerTitle: string; uthmani: string; indopak: string; clock24: string; largeText: string;
  pageTheme: string; white: string; cream: string; green: string; dark: string;
  remindersTitle: string; dailyAyahTime: string; dailyHadith: string; dailyHadithTime: string;
  offlineTitle: string; surahsCount: string; clearCache: string; replay: string;
  footer: string; iosTitle: string; iosStep1: string; iosStep2: string; close: string;
  on: string; off: string; exported: string; restored: string; invalid: string; cleared: string;
  cancel: string; save: string;
}
const SET: Record<LanguageCode, SetStrings> = {
  en: { heroSub: 'All preferences and bookmarks stay strictly on your device — no account, no ads, no tracking.', noAccount: 'No account', noAds: 'No ads', onDevice: 'On-device', installIOS: 'Install on iOS', readerTitle: 'Quran Reader & Accessibility', uthmani: 'Uthmani (Madani)', indopak: 'IndoPak (South Asian)', clock24: '24-Hour Clock', largeText: 'Large UI Text', pageTheme: 'Quran Page Theme', white: 'White', cream: 'Cream', green: 'Green', dark: 'Dark', remindersTitle: 'Daily Gentle Reminders', dailyAyahTime: 'Daily ayah time', dailyHadith: 'Daily Hadith', dailyHadithTime: 'Daily hadith time', offlineTitle: 'Offline Data & Backup', surahsCount: '{n} surahs', clearCache: 'Clear Cache', replay: 'Replay Opening', footer: 'QirvoGlow — Quran & Dua · Quran text & translations sourced from open public repositories (Quran.com API, Tanzil, AlQuran Cloud). Recitations via EveryAyah public audio archives.', iosTitle: 'Install QirvoGlow on iOS', iosStep1: '1. Tap the Share icon in Safari.', iosStep2: '2. Scroll down and tap Add to Home Screen.', close: 'Close', on: 'ON', off: 'OFF', exported: 'Backup file exported successfully.', restored: 'Backup restored successfully.', invalid: 'Invalid backup file.', cleared: 'Cached surahs cleared.', cancel: 'Cancel', save: '✓ Save' },
  bn: { heroSub: 'সব সেটিংস ও বুকমার্ক আপনার ফোনেই থাকে — কোনো অ্যাকাউন্ট, বিজ্ঞাপন বা ট্র্যাকিং নেই।', noAccount: 'অ্যাকাউন্ট নেই', noAds: 'বিজ্ঞাপন নেই', onDevice: 'ফোনেই থাকে', installIOS: 'iOS-এ ইনস্টল করুন', readerTitle: 'কুরআন পাঠ ও সুবিধা', uthmani: 'উসমানি (মাদানি)', indopak: 'ইন্দোপাক (দক্ষিণ এশীয়)', clock24: '২৪-ঘণ্টার ঘড়ি', largeText: 'বড় লেখা', pageTheme: 'কুরআনের পাতার থিম', white: 'সাদা', cream: 'ক্রিম', green: 'সবুজ', dark: 'কালো', remindersTitle: 'দৈনিক মনে করিয়ে দেওয়া', dailyAyahTime: 'দৈনিক আয়াতের সময়', dailyHadith: 'দৈনিক হাদিস', dailyHadithTime: 'দৈনিক হাদিসের সময়', offlineTitle: 'অফলাইন তথ্য ও ব্যাকআপ', surahsCount: '{n}টি সূরা', clearCache: 'সংরক্ষিত মুছুন', replay: 'শুরুর অ্যানিমেশন আবার দেখুন', footer: 'QirvoGlow — কুরআন ও দুআ · কুরআনের পাঠ ও অনুবাদ উন্মুক্ত উৎস থেকে (Quran.com, Tanzil, AlQuran Cloud)। তিলাওয়াত EveryAyah থেকে।', iosTitle: 'iOS-এ QirvoGlow ইনস্টল করুন', iosStep1: '১. Safari-তে শেয়ার আইকনে ট্যাপ করুন।', iosStep2: '২. নিচে গিয়ে “Add to Home Screen” চাপুন।', close: 'বন্ধ করুন', on: 'চালু', off: 'বন্ধ', exported: 'ব্যাকআপ ফাইল তৈরি হয়েছে।', restored: 'ব্যাকআপ ফিরিয়ে আনা হয়েছে।', invalid: 'ফাইলটি ঠিক নয়।', cleared: 'সংরক্ষিত সূরা মুছে ফেলা হয়েছে।', cancel: 'বাতিল', save: '✓ ঠিক আছে' },
  ru: { heroSub: 'Все настройки и закладки остаются только на вашем устройстве — без аккаунта, рекламы и отслеживания.', noAccount: 'Без аккаунта', noAds: 'Без рекламы', onDevice: 'На устройстве', installIOS: 'Установить на iOS', readerTitle: 'Чтение Корана и доступность', uthmani: 'Усмани (мединский)', indopak: 'ИндоПак (южноазиатский)', clock24: '24-часовой формат', largeText: 'Крупный текст', pageTheme: 'Тема страницы Корана', white: 'Белый', cream: 'Кремовый', green: 'Зелёный', dark: 'Тёмный', remindersTitle: 'Ежедневные напоминания', dailyAyahTime: 'Время аята дня', dailyHadith: 'Хадис дня', dailyHadithTime: 'Время хадиса дня', offlineTitle: 'Офлайн-данные и копия', surahsCount: '{n} сур', clearCache: 'Очистить кэш', replay: 'Повторить заставку', footer: 'QirvoGlow — Коран и дуа · Текст Корана и переводы из открытых источников (Quran.com API, Tanzil, AlQuran Cloud). Чтения — из архивов EveryAyah.', iosTitle: 'Установить QirvoGlow на iOS', iosStep1: '1. Нажмите значок «Поделиться» в Safari.', iosStep2: '2. Прокрутите вниз и нажмите «На экран Домой».', close: 'Закрыть', on: 'ВКЛ', off: 'ВЫКЛ', exported: 'Файл копии успешно создан.', restored: 'Копия успешно восстановлена.', invalid: 'Неверный файл копии.', cleared: 'Сохранённые суры удалены.', cancel: 'Отмена', save: '✓ Сохранить' },
  es: { heroSub: 'Todas las preferencias y marcadores quedan solo en tu dispositivo: sin cuenta, sin anuncios y sin rastreo.', noAccount: 'Sin cuenta', noAds: 'Sin anuncios', onDevice: 'En el dispositivo', installIOS: 'Instalar en iOS', readerTitle: 'Lector del Corán y accesibilidad', uthmani: 'Uthmani (Madani)', indopak: 'IndoPak (Asia del Sur)', clock24: 'Reloj de 24 horas', largeText: 'Texto grande', pageTheme: 'Tema de página del Corán', white: 'Blanco', cream: 'Crema', green: 'Verde', dark: 'Oscuro', remindersTitle: 'Recordatorios diarios', dailyAyahTime: 'Hora de la aleya diaria', dailyHadith: 'Hadiz diario', dailyHadithTime: 'Hora del hadiz diario', offlineTitle: 'Datos sin conexión y copia', surahsCount: '{n} suras', clearCache: 'Borrar caché', replay: 'Repetir apertura', footer: 'QirvoGlow — Corán y dua · Texto del Corán y traducciones de fuentes abiertas (Quran.com API, Tanzil, AlQuran Cloud). Recitaciones de EveryAyah.', iosTitle: 'Instalar QirvoGlow en iOS', iosStep1: '1. Toca el icono Compartir en Safari.', iosStep2: '2. Baja y toca «Añadir a pantalla de inicio».', close: 'Cerrar', on: 'Sí', off: 'No', exported: 'Copia exportada correctamente.', restored: 'Copia restaurada correctamente.', invalid: 'Archivo de copia no válido.', cleared: 'Suras guardadas borradas.', cancel: 'Cancelar', save: '✓ Guardar' },
  ur: { heroSub: 'تمام ترجیحات اور بک مارکس صرف آپ کے آلے میں رہتے ہیں — کوئی اکاؤنٹ، اشتہار یا ٹریکنگ نہیں۔', noAccount: 'کوئی اکاؤنٹ نہیں', noAds: 'کوئی اشتہار نہیں', onDevice: 'آلے میں ہی', installIOS: 'iOS پر انسٹال کریں', readerTitle: 'قرآن خوانی اور سہولت', uthmani: 'عثمانی (مدنی)', indopak: 'انڈوپاک (جنوبی ایشیائی)', clock24: '24 گھنٹے کی گھڑی', largeText: 'بڑا متن', pageTheme: 'قرآن صفحہ تھیم', white: 'سفید', cream: 'کریمی', green: 'سبز', dark: 'کالا', remindersTitle: 'روزانہ یاد دہانیاں', dailyAyahTime: 'روزانہ آیت کا وقت', dailyHadith: 'روزانہ حدیث', dailyHadithTime: 'روزانہ حدیث کا وقت', offlineTitle: 'آف لائن ڈیٹا اور بیک اپ', surahsCount: '{n} سورتیں', clearCache: 'محفوظ شدہ مٹائیں', replay: 'آغاز دوبارہ دیکھیں', footer: 'QirvoGlow — قرآن و دعا · قرآن کا متن اور تراجم کھلے ذرائع سے (Quran.com API, Tanzil, AlQuran Cloud)۔ تلاوت EveryAyah سے۔', iosTitle: 'iOS پر QirvoGlow انسٹال کریں', iosStep1: '۱۔ Safari میں شیئر آئیکن دبائیں۔', iosStep2: '۲۔ نیچے جا کر “Add to Home Screen” دبائیں۔', close: 'بند کریں', on: 'آن', off: 'آف', exported: 'بیک اپ فائل بن گئی۔', restored: 'بیک اپ بحال ہو گیا۔', invalid: 'فائل درست نہیں۔', cleared: 'محفوظ سورتیں مٹا دی گئیں۔', cancel: 'منسوخ', save: '✓ ٹھیک ہے' },
  hi: { heroSub: 'सभी सेटिंग्स और बुकमार्क सिर्फ़ आपके डिवाइस पर रहते हैं — कोई अकाउंट, विज्ञापन या ट्रैकिंग नहीं।', noAccount: 'कोई अकाउंट नहीं', noAds: 'कोई विज्ञापन नहीं', onDevice: 'डिवाइस पर ही', installIOS: 'iOS पर इंस्टॉल करें', readerTitle: 'क़ुरआन पाठ और सुविधा', uthmani: 'उस्मानी (मदनी)', indopak: 'इंडोपाक (दक्षिण एशियाई)', clock24: '24-घंटे की घड़ी', largeText: 'बड़ा टेक्स्ट', pageTheme: 'क़ुरआन पृष्ठ थीम', white: 'सफ़ेद', cream: 'क्रीम', green: 'हरा', dark: 'काला', remindersTitle: 'दैनिक अनुस्मारक', dailyAyahTime: 'दैनिक आयत का समय', dailyHadith: 'दैनिक हदीस', dailyHadithTime: 'दैनिक हदीस का समय', offlineTitle: 'ऑफ़लाइन डेटा और बैकअप', surahsCount: '{n} सूरह', clearCache: 'सहेजा मिटाएँ', replay: 'शुरुआत फिर देखें', footer: 'QirvoGlow — क़ुरआन व दुआ · क़ुरआन पाठ और अनुवाद खुले स्रोतों से (Quran.com API, Tanzil, AlQuran Cloud)। तिलावत EveryAyah से।', iosTitle: 'iOS पर QirvoGlow इंस्टॉल करें', iosStep1: '1. Safari में शेयर आइकन टैप करें।', iosStep2: '2. नीचे जाकर “Add to Home Screen” दबाएँ।', close: 'बंद करें', on: 'चालू', off: 'बंद', exported: 'बैकअप फ़ाइल बन गई।', restored: 'बैकअप बहाल हो गया।', invalid: 'फ़ाइल सही नहीं है।', cleared: 'सहेजे सूरह मिटा दिए गए।', cancel: 'रद्द करें', save: '✓ ठीक है' },
  id: { heroSub: 'Semua preferensi dan markah hanya tersimpan di perangkat Anda — tanpa akun, iklan, atau pelacakan.', noAccount: 'Tanpa akun', noAds: 'Tanpa iklan', onDevice: 'Di perangkat', installIOS: 'Instal di iOS', readerTitle: 'Pembaca Quran & Aksesibilitas', uthmani: 'Utsmani (Madani)', indopak: 'IndoPak (Asia Selatan)', clock24: 'Jam 24 Jam', largeText: 'Teks Besar', pageTheme: 'Tema Halaman Quran', white: 'Putih', cream: 'Krem', green: 'Hijau', dark: 'Gelap', remindersTitle: 'Pengingat Harian', dailyAyahTime: 'Waktu ayat harian', dailyHadith: 'Hadis Harian', dailyHadithTime: 'Waktu hadis harian', offlineTitle: 'Data Offline & Cadangan', surahsCount: '{n} surah', clearCache: 'Hapus Cache', replay: 'Putar Ulang Pembuka', footer: 'QirvoGlow — Quran & Doa · Teks Quran dan terjemahan dari sumber terbuka (Quran.com API, Tanzil, AlQuran Cloud). Tilawah dari EveryAyah.', iosTitle: 'Instal QirvoGlow di iOS', iosStep1: '1. Ketuk ikon Bagikan di Safari.', iosStep2: '2. Gulir ke bawah dan ketuk “Add to Home Screen”.', close: 'Tutup', on: 'Hidup', off: 'Mati', exported: 'Berkas cadangan berhasil dibuat.', restored: 'Cadangan berhasil dipulihkan.', invalid: 'Berkas cadangan tidak valid.', cleared: 'Surah tersimpan dihapus.', cancel: 'Batal', save: '✓ Simpan' },
  tr: { heroSub: 'Tüm tercihler ve yer imleri yalnızca cihazınızda kalır — hesap, reklam veya takip yok.', noAccount: 'Hesap yok', noAds: 'Reklam yok', onDevice: 'Cihazda', installIOS: 'iOS’a Kur', readerTitle: 'Kur’an Okuyucu ve Erişilebilirlik', uthmani: 'Osmani (Medine)', indopak: 'Hint-Pak (Güney Asya)', clock24: '24 Saatlik Saat', largeText: 'Büyük Yazı', pageTheme: 'Kur’an Sayfa Teması', white: 'Beyaz', cream: 'Krem', green: 'Yeşil', dark: 'Koyu', remindersTitle: 'Günlük Hatırlatmalar', dailyAyahTime: 'Günlük ayet saati', dailyHadith: 'Günlük Hadis', dailyHadithTime: 'Günlük hadis saati', offlineTitle: 'Çevrimdışı Veri ve Yedek', surahsCount: '{n} sure', clearCache: 'Önbelleği Temizle', replay: 'Açılışı Tekrar Oynat', footer: 'QirvoGlow — Kur’an ve Dua · Kur’an metni ve mealler açık kaynaklardan (Quran.com API, Tanzil, AlQuran Cloud). Tilavet EveryAyah’tan.', iosTitle: 'QirvoGlow’u iOS’a Kur', iosStep1: '1. Safari’de Paylaş simgesine dokunun.', iosStep2: '2. Aşağı kaydırıp “Ana Ekrana Ekle”ye dokunun.', close: 'Kapat', on: 'Açık', off: 'Kapalı', exported: 'Yedek dosyası oluşturuldu.', restored: 'Yedek geri yüklendi.', invalid: 'Geçersiz yedek dosyası.', cleared: 'Kaydedilen sureler silindi.', cancel: 'İptal', save: '✓ Kaydet' },
  fr: { heroSub: 'Toutes les préférences et favoris restent sur votre appareil — sans compte, sans publicité ni suivi.', noAccount: 'Sans compte', noAds: 'Sans publicité', onDevice: 'Sur l’appareil', installIOS: 'Installer sur iOS', readerTitle: 'Lecteur du Coran et accessibilité', uthmani: 'Outhmani (Madani)', indopak: 'IndoPak (Asie du Sud)', clock24: 'Horloge 24 h', largeText: 'Grand texte', pageTheme: 'Thème de page du Coran', white: 'Blanc', cream: 'Crème', green: 'Vert', dark: 'Sombre', remindersTitle: 'Rappels quotidiens', dailyAyahTime: 'Heure du verset quotidien', dailyHadith: 'Hadith quotidien', dailyHadithTime: 'Heure du hadith quotidien', offlineTitle: 'Données hors ligne et sauvegarde', surahsCount: '{n} sourates', clearCache: 'Vider le cache', replay: 'Revoir l’ouverture', footer: 'QirvoGlow — Coran et dua · Texte du Coran et traductions de sources ouvertes (Quran.com API, Tanzil, AlQuran Cloud). Récitations via EveryAyah.', iosTitle: 'Installer QirvoGlow sur iOS', iosStep1: '1. Touchez l’icône Partager dans Safari.', iosStep2: '2. Faites défiler et touchez « Sur l’écran d’accueil ».', close: 'Fermer', on: 'Oui', off: 'Non', exported: 'Sauvegarde exportée avec succès.', restored: 'Sauvegarde restaurée avec succès.', invalid: 'Fichier de sauvegarde invalide.', cleared: 'Sourates en cache supprimées.', cancel: 'Annuler', save: '✓ Enregistrer' },
  ms: { heroSub: 'Semua pilihan dan penanda hanya kekal pada peranti anda — tiada akaun, iklan atau penjejakan.', noAccount: 'Tiada akaun', noAds: 'Tiada iklan', onDevice: 'Pada peranti', installIOS: 'Pasang pada iOS', readerTitle: 'Pembaca Quran & Kebolehcapaian', uthmani: 'Uthmani (Madani)', indopak: 'IndoPak (Asia Selatan)', clock24: 'Jam 24 Jam', largeText: 'Teks Besar', pageTheme: 'Tema Halaman Quran', white: 'Putih', cream: 'Krim', green: 'Hijau', dark: 'Gelap', remindersTitle: 'Peringatan Harian', dailyAyahTime: 'Masa ayat harian', dailyHadith: 'Hadis Harian', dailyHadithTime: 'Masa hadis harian', offlineTitle: 'Data Luar Talian & Sandaran', surahsCount: '{n} surah', clearCache: 'Kosongkan Cache', replay: 'Main Semula Pembuka', footer: 'QirvoGlow — Quran & Doa · Teks Quran dan terjemahan daripada sumber terbuka (Quran.com API, Tanzil, AlQuran Cloud). Tilawah daripada EveryAyah.', iosTitle: 'Pasang QirvoGlow pada iOS', iosStep1: '1. Ketik ikon Kongsi dalam Safari.', iosStep2: '2. Tatal ke bawah dan ketik “Add to Home Screen”.', close: 'Tutup', on: 'Hidup', off: 'Mati', exported: 'Fail sandaran berjaya dibuat.', restored: 'Sandaran berjaya dipulihkan.', invalid: 'Fail sandaran tidak sah.', cleared: 'Surah tersimpan dipadam.', cancel: 'Batal', save: '✓ Simpan' },
  ar: { heroSub: 'تبقى جميع التفضيلات والعلامات على جهازك فقط — بلا حساب ولا إعلانات ولا تتبع.', noAccount: 'بلا حساب', noAds: 'بلا إعلانات', onDevice: 'على الجهاز', installIOS: 'التثبيت على iOS', readerTitle: 'قارئ القرآن وإمكانية الوصول', uthmani: 'العثماني (المدني)', indopak: 'الهندي الباكستاني (جنوب آسيا)', clock24: 'ساعة ٢٤ ساعة', largeText: 'نص كبير', pageTheme: 'سمة صفحة القرآن', white: 'أبيض', cream: 'كريمي', green: 'أخضر', dark: 'داكن', remindersTitle: 'تذكيرات يومية', dailyAyahTime: 'وقت آية اليوم', dailyHadith: 'حديث اليوم', dailyHadithTime: 'وقت حديث اليوم', offlineTitle: 'البيانات دون إنترنت والنسخ الاحتياطي', surahsCount: '{n} سورة', clearCache: 'مسح المحفوظ', replay: 'إعادة عرض الافتتاح', footer: 'QirvoGlow — القرآن والدعاء · نص القرآن وترجماته من مصادر مفتوحة (Quran.com API, Tanzil, AlQuran Cloud). التلاوات من EveryAyah.', iosTitle: 'تثبيت QirvoGlow على iOS', iosStep1: '١. اضغط أيقونة المشاركة في Safari.', iosStep2: '٢. مرّر لأسفل واضغط «إضافة إلى الشاشة الرئيسية».', close: 'إغلاق', on: 'تشغيل', off: 'إيقاف', exported: 'تم إنشاء ملف النسخة الاحتياطية.', restored: 'تمت استعادة النسخة الاحتياطية.', invalid: 'ملف نسخة غير صالح.', cleared: 'تم حذف السور المحفوظة.', cancel: 'إلغاء', save: '✓ حفظ' },
};

interface SettingsViewProps {
  settings: AppSettings;
  strings: TranslationStrings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => string;
  onImportBackup: (raw: string) => boolean;
  onReplayOpening: () => void;
}

/* Section header: gold icon medallion + title + fading gold rule */
const SectionHead: React.FC<{ icon: React.ReactNode; title: string; badge?: string }> = ({ icon, title, badge }) => (
  <div className="qg-set-head">
    <span className="qg-set-medallion" aria-hidden="true">{icon}</span>
    <h2 className="qg-set-title">{title}</h2>
    <span className="qg-set-rule" aria-hidden="true" />
    {badge ? <span className="qg-set-badge">{badge}</span> : null}
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  strings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onReplayOpening,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cacheCount, setCacheCount] = useState(() => getCachedSurahCount());
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const bn = settings.language === 'bn';
  const L = SET[settings.language] || SET.en;

  const handleExport = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QirvoGlow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(L.exported);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result || ''));
      setStatusMsg(ok ? L.restored : L.invalid);
    };
    reader.readAsText(file);
  };

  const reminderRow = (
    icon: React.ReactNode,
    label: string,
    time: string,
    timeLabel: string,
    enabled: boolean,
    onTime: (v: string) => void,
    onToggle: () => void,
  ) => (
    <div className={`qg-set-remind${enabled ? ' qg-set-remind-on' : ''}`}>
      <span className="qg-set-disc" aria-hidden="true">{icon}</span>
      <div className="qg-set-remind-main">
        <div className="qg-set-remind-label">{label}</div>
        <QgTimePicker value={time} onChange={onTime} bn={bn} label={timeLabel} cancelLabel={L.cancel} saveLabel={L.save} />
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={label}
        onClick={onToggle}
        className={`qg-set-switch${enabled ? ' qg-set-switch-on' : ''}`}
      >
        <span className="qg-set-switch-text" aria-hidden="true">{enabled ? L.on : L.off}</span>
        <span className="qg-set-knob" />
      </button>
    </div>
  );

  return (
    <div className="qg-enter qg-settings max-w-3xl mx-auto space-y-5 pb-20">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="qg-set-hero">
        <div className="qg-set-ornament" aria-hidden="true">❖&nbsp;&nbsp;☾&nbsp;&nbsp;❖</div>
        <div className="qg-set-hero-row">
          <span className="qg-set-hero-icon" aria-hidden="true">
            <img decoding="async" src="/icons/nav-settings.png" alt="" />
          </span>
          <div className="qg-set-hero-text">
            <h1 className="qg-set-hero-title font-display">{strings.navSettings}</h1>
            <p className="qg-set-hero-sub">
{L.heroSub}
            </p>
          </div>
        </div>
        <div className="qg-set-hero-foot">
          <span className="qg-set-chip">
            <SetIcon name="shield" className="qg-set-ico-sm" />
            {L.noAccount}
          </span>
          <span className="qg-set-chip">
            <SetIcon name="shield" className="qg-set-ico-sm" />
            {L.noAds}
          </span>
          <span className="qg-set-chip">
            <SetIcon name="shield" className="qg-set-ico-sm" />
            {L.onDevice}
          </span>
          {!isInstalled && isInstallable && (
            <button type="button" onClick={install} className="qg-set-install">
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {strings.installApp}
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button type="button" onClick={() => setShowIOSGuide(true)} className="qg-set-install">
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {L.installIOS}
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="qg-set-status" role="status">
          <span className="qg-set-status-check" aria-hidden="true"><Check className="w-3.5 h-3.5" /></span>
          {statusMsg}
        </div>
      )}

      {/* ── Language ─────────────────────────────────────────── */}
      <section className="qg-set-card">
        <SectionHead
          icon={<SetIcon name="language" className="qg-set-ico" />}
          title={strings.language}
          badge={bn ? bnDigits(LANGUAGES.length) : String(LANGUAGES.length)}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {LANGUAGES.map((l) => {
            const active = settings.language === l.code;
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ language: l.code as LanguageCode })}
                className={`qg-set-lang${active ? ' qg-set-lang-active' : ''}`}
              >
                <span className="qg-set-flag" aria-hidden="true">{l.flag}</span>
                <span className="qg-set-lang-text">
                  <span className="qg-set-lang-native">{l.nativeName}</span>
                  <span className="qg-set-lang-name">{l.name}</span>
                </span>
                {active && (
                  <span className="qg-set-check" aria-hidden="true"><Check className="w-3 h-3" strokeWidth={3.5} /></span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Appearance ───────────────────────────────────────── */}
      <section className="qg-set-card">
        <SectionHead icon={<SetIcon name="appearance" className="qg-set-ico" />} title={strings.theme} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              { id: 'dark', label: strings.themeDark, icon: 'moon', cls: 'qg-set-look-dark' },
              { id: 'amoled', label: strings.themeAmoled, icon: 'phone', cls: 'qg-set-look-amoled' },
              { id: 'light', label: strings.themeLight, icon: 'sun', cls: 'qg-set-look-light' },
              { id: 'daylight', label: strings.themeDaylight, icon: 'sun', cls: 'qg-set-look-daylight' },
            ] as Array<{ id: ThemeMode; label: string; icon: string; cls: string }>
          ).map((t) => {
                        const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings(pickThemePatch(settings, t.id))}
                className={`qg-set-look${active ? ' qg-set-look-active' : ''}`}
              >
                <span className={`qg-set-look-preview ${t.cls}`} aria-hidden="true">
                  <span className="qg-set-look-orb"><SetIcon name={t.icon} className="qg-set-ico" /></span>
                  <span className="qg-set-look-lines"><i /><i /></span>
                </span>
                <span className="qg-set-look-label">{t.label}</span>
                {active && (
                  <span className="qg-set-check qg-set-check-corner" aria-hidden="true"><Check className="w-3 h-3" strokeWidth={3.5} /></span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Quran reader ─────────────────────────────────────── */}
      <section className="qg-set-card">
        <SectionHead
          icon={<SetIcon name="reader" className="qg-set-ico" />}
          title={L.readerTitle}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 block">
            <span className="qg-set-label">{strings.script}</span>
            <QgSelect
              title={strings.script}
              value={settings.script}
              onChange={(v) => onUpdateSettings({ script: v as 'uthmani' | 'indopak' })}
              options={[
                { value: 'uthmani', img: '/icons/uthmani.svg', label: L.uthmani },
                { value: 'indopak', img: '/icons/indopak.svg', label: L.indopak },
              ]}
            />
          </div>

          <div className="space-y-1.5 block">
            <span className="qg-set-label">{strings.reciter}</span>
            <QgSelect
              title={strings.reciter}
              value={settings.reciterId}
              onChange={(v) => onUpdateSettings({ reciterId: v })}
              options={RECITERS.map((r) => ({
                value: r.id,
                icon: r.arabicName.trim()[0],
                label: bn ? (r.bnName || r.name) : T(r.name),
                sublabel: r.arabicName,
              }))}
            />
          </div>
        </div>

        <div className="qg-set-fontbox">
          <div className="flex justify-between items-center">
            <span className="qg-set-label">{strings.fontSize}</span>
            <span className="qg-set-badge font-mono-num">{bn ? bnDigits(settings.arabicFontSize) : settings.arabicFontSize}px</span>
          </div>
          <div className="qg-set-preview" dir="rtl" aria-hidden="true">
            <span style={{ fontSize: `${settings.arabicFontSize}px` }}>
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </span>
          </div>
          <input
            type="range"
            min={22}
            max={46}
            value={settings.arabicFontSize}
            aria-label={strings.fontSize}
            onChange={(e) => onUpdateSettings({ arabicFontSize: Number(e.target.value) })}
            className="qg-set-range"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              ['wordGlowEnabled', strings.glowFollow],
              ['showTajweed', strings.tajweed],
              ['use24Hour', L.clock24],
              ['largeUiText', L.largeText],
            ] as const
          ).map(([key, label]) => {
            const on = Boolean(settings[key]);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => onUpdateSettings({ [key]: !settings[key] })}
                className={`qg-set-toggle${on ? ' qg-set-toggle-on' : ''}`}
              >
                <span className="qg-set-toggle-dot" aria-hidden="true">{on && <Check className="w-3 h-3" strokeWidth={3.5} />}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <p className="qg-set-label" style={{ marginBottom: 8 }}>{L.pageTheme}</p>
          <div className="grid grid-cols-4 gap-2.5">
            {([
              ['white', '#ffffff', '#13251e', L.white],
              ['cream', '#faf3df', '#2a2113', L.cream],
              ['green', '#0a2e22', '#eafff3', L.green],
              ['dark', '#101418', '#eef2f0', L.dark],
            ] as const).map(([id, bg, fg, label]) => {
              const active = (settings.readerTheme || 'white') === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ readerTheme: id })}
                  className={`qg-set-swatch${active ? ' qg-set-swatch-active' : ''}`}
                >
                  <span className="qg-set-swatch-page" style={{ backgroundColor: bg, color: fg }} aria-hidden="true">ٱقْرَأْ</span>
                  <span className="qg-set-swatch-label">{label}</span>
                  {active && (
                    <span className="qg-set-check qg-set-check-corner" aria-hidden="true"><Check className="w-3 h-3" strokeWidth={3.5} /></span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Daily reminders ──────────────────────────────────── */}
      <section className="qg-set-card">
        <SectionHead
          icon={<SetIcon name="bell" className="qg-set-ico" />}
          title={L.remindersTitle}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {reminderRow(
            <SetIcon name="ayah" className="qg-set-ico" />,
            strings.dailyAyah,
            settings.dailyAyahTime,
            L.dailyAyahTime,
            settings.dailyAyahEnabled,
            (v) => onUpdateSettings({ dailyAyahTime: v }),
            () => onUpdateSettings({ dailyAyahEnabled: !settings.dailyAyahEnabled }),
          )}
          {reminderRow(
            <SetIcon name="hadith" className="qg-set-ico" />,
            L.dailyHadith,
            settings.dailyHadithTime,
            L.dailyHadithTime,
            settings.dailyHadithEnabled,
            (v) => onUpdateSettings({ dailyHadithTime: v }),
            () => onUpdateSettings({ dailyHadithEnabled: !settings.dailyHadithEnabled }),
          )}
        </div>
      </section>

      {/* ── Offline & backup ─────────────────────────────────── */}
      <section className="qg-set-card">
        <SectionHead
          icon={<SetIcon name="database" className="qg-set-ico" />}
          title={L.offlineTitle}
          badge={L.surahsCount.replace('{n}', bn ? bnDigits(cacheCount) : String(cacheCount))}
        />
        <p className="qg-set-note">{strings.offlinePackNote}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={handleExport} className="qg-set-action qg-set-action-gold">
            <span className="qg-set-disc" aria-hidden="true"><SetIcon name="export" className="qg-set-ico" /></span>
            <span>{strings.backupData}</span>
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="qg-set-action">
            <span className="qg-set-disc" aria-hidden="true"><SetIcon name="restore" className="qg-set-ico" /></span>
            <span>{strings.restoreData}</span>
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => {
              clearSurahCache();
              setCacheCount(0);
              setStatusMsg(L.cleared);
            }}
            className="qg-set-action"
          >
            <span className="qg-set-disc" aria-hidden="true"><SetIcon name="clear" className="qg-set-ico" /></span>
            <span>{L.clearCache}</span>
          </button>
          <button type="button" onClick={onReplayOpening} className="qg-set-action">
            <span className="qg-set-disc" aria-hidden="true"><SetIcon name="replay" className="qg-set-ico" /></span>
            <span>{L.replay}</span>
          </button>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <div className="qg-set-footer">
        <div className="qgf-bism" lang="ar" dir="rtl" aria-hidden="true">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        <div className="qgf-name">Qirvo<b>Glow</b></div>
        <div className="qgf-tag">{L.footer.split(' · ')[0].replace('QirvoGlow — ', '')}</div>
        <div className="qgf-rule" aria-hidden="true"><i />✦<i /></div>
        <dl className="qgf-src">
          <dt>{settings.language === 'bn' ? 'কুরআনের পাঠ ও অনুবাদ' : T('Quran text & translations')}</dt>
          <dd>
            <a href="https://quran.com" target="_blank" rel="noopener noreferrer">Quran.com</a>
            <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer">Tanzil</a>
            <a href="https://alquran.cloud" target="_blank" rel="noopener noreferrer">AlQuran Cloud</a>
          </dd>
          <dt>{settings.language === 'bn' ? 'তিলাওয়াত' : T('Recitations')}</dt>
          <dd><a href="https://everyayah.com" target="_blank" rel="noopener noreferrer">EveryAyah</a></dd>
          <dt>{settings.language === 'bn' ? 'অনুবাদক' : T('Translators')}</dt>
          <dd className="qgf-translators">{settings.language === 'bn' ? 'অনুবাদের স্বত্ব সংশ্লিষ্ট অনুবাদকদের।' : T('Each translation remains the copyright of its own translator.')}</dd>
        </dl>
        <div className="qgf-dev" dir="ltr"><small>Developed with <b aria-label="love">♥</b> by</small><Signature /></div>
        <a className="qgf-privacy" href="https://muslim27.github.io/qirvoglow/privacy.html" target="_blank" rel="noopener noreferrer">{settings.language === 'bn' ? 'গোপনীয়তা নীতি' : T('Privacy Policy')}</a>
      </div>

      {showIOSGuide && (
        <div className="qg-set-modal-backdrop" onClick={() => setShowIOSGuide(false)}>
          <div className="qg-set-modal" onClick={(e) => e.stopPropagation()}>
            <div className="qg-set-ornament" aria-hidden="true">❖&nbsp;&nbsp;☾&nbsp;&nbsp;❖</div>
            <h3 className="qg-set-modal-title">
              {L.iosTitle}
            </h3>
            <p className="qg-set-modal-text">
{L.iosStep1}<br />{L.iosStep2}
            </p>
            <button type="button" onClick={() => setShowIOSGuide(false)} className="qg-set-modal-btn">
              {L.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
