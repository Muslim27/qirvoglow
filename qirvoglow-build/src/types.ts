import type { AsrSchool, CalcMethodId, PrayerName } from './lib/islamicMath';

export type LanguageCode =
  | 'en'
  | 'bn'
  | 'ru'
  | 'es'
  | 'ur'
  | 'hi'
  | 'id'
  | 'tr'
  | 'fr'
  | 'ms'
  | 'ar';

export type ThemeMode = 'dark' | 'amoled' | 'light' | 'daylight';
export type QuranScript = 'uthmani' | 'indopak';
export type AppTab = 'home' | 'quran' | 'worship' | 'library' | 'settings';
export type WorshipSubView = 'prayer' | 'fajr' | 'qibla' | 'dhikr' | 'names' | 'lock';
export type LibrarySubView = 'adhkar' | 'hisnul' | 'hadith' | 'calendar' | 'zakat';
export type ReaderViewMode = 'surah' | 'page';
export type RepeatMode = 'off' | '1x' | '3x' | 'loop';
export type AdhanSoundId = 'makkah' | 'madinah' | 'aqsa' | 'soft-bell';
export type FajrChallengeType = 'math' | 'phrase' | 'shake';

export interface AlarmItem {
  id: string;
  type: 'prayer' | 'custom';
  prayer?: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  offset: number; // minutes relative to the prayer time
  time: string; // HH:MM, custom alarms
  days: number[]; // 0 = Sunday
  label: string;
  challenge: FajrChallengeType | 'none';
  enabled: boolean;
  sound?: string; // phone audio chosen by the user (empty = default alarm tone)
  soundName?: string;
}

export interface Bookmark {
  id: string; // `${surah}:${ayah}`
  surah: number;
  ayah: number;
  surahName: string;
  arabicSnippet: string;
  translationSnippet: string;
  createdAt: number;
}

export interface AyahNote {
  id: string; // `${surah}:${ayah}`
  surah: number;
  ayah: number;
  text: string;
  updatedAt: number;
}

export interface LastRead {
  surah: number;
  ayah: number;
  page: number;
  surahName: string;
  surahArabic: string;
  updatedAt: number;
}

export interface DhikrHistoryEntry {
  id: string;
  label: string;
  arabic: string;
  count: number;
  target: number;
  completedAt: number;
}

export interface PrayerAdhanPrefs {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
}

export interface AppSettings {
  language: LanguageCode;
  theme: ThemeMode;
  lastLightTheme?: 'light' | 'daylight';
  lastDarkTheme?: 'dark' | 'amoled';
  readerTheme: 'white' | 'cream' | 'green' | 'dark';
  script: QuranScript;
  arabicFontSize: number; // px (22..46)
  showTranslation: boolean;
  showTransliteration: boolean;
  showTajweed: boolean;
  wordGlowEnabled: boolean;
  reciterId: string;
  playbackSpeed: number;
  use24Hour: boolean;
  calcMethod: CalcMethodId;
  asrSchool: AsrSchool;
  cityId: string;
  customLat: number | null;
  customLng: number | null;
  customCityName: string | null;
  adhanSound: AdhanSoundId;
  prayerAdhan: PrayerAdhanPrefs;
  fajrAlarmEnabled: boolean;
  fajrAlarmTime: string; // HH:MM
  fajrChallenge: FajrChallengeType;
  alarms?: AlarmItem[];
  dailyAyahTime: string; // HH:MM
  dailyHadithTime: string; // HH:MM
  dailyAyahEnabled: boolean;
  dailyHadithEnabled: boolean;
  hijriAdjustment: number; // -2..+2
  highContrast: boolean;
  largeUiText: boolean;
  onboardingCompleted: boolean;
}

export interface UserProgress {
  readingStreak: number;
  lastReadDate: string; // YYYY-MM-DD
  ayahsReadToday: number;
  totalAyahsRead: number;
  fajrStreak: number;
  lastFajrDate: string;
  gems: number;
  namesQuizBest: number;
  namesQuizAnswered: number;
  fastedDays: string[]; // YYYY-MM-DD in Ramadan
  adhkarCompletedCounts: Record<string, number>;
  favoriteDuas: string[];
  bookmarkedHadiths: string[];
  dhikrHistory: DhikrHistoryEntry[];
}

export interface QuranWord {
  position: number;
  textUthmani: string;
  textIndopak?: string;
  transliteration: string;
  meaningEn: string;
  meaningBn?: string;
  grammar?: string;
  isEndMarker?: boolean;
}

export interface QuranAyah {
  number: number; // ayah in surah
  verseKey: string; // "1:1"
  pageNumber: number;
  juzNumber: number;
  textUthmani: string;
  textIndopak?: string;
  translation: string;
  transliteration?: string;
  words: QuranWord[];
  tafsir?: string;
  audioUrl?: string;
  segments?: Array<[number, number, number]>;
}

export interface SurahMeta {
  number: number;
  nameArabic: string;
  nameSimple: string;
  nameEnglish: string;
  ayahCount: number;
  revelation: 'Meccan' | 'Medinan';
  startPage: number;
  startJuz: number;
}

export interface Reciter {
  id: string;
  name: string;
  bnName?: string;
  arabicName: string;
  style: string;
  everyAyahFolder: string;
  quranComId: number;
}

export interface DuaItem {
  parts?: Array<{ nameEn?: string; nameBn?: string; bismillah?: string; ayahs: Array<[number, string]> }>;
  id: string;
  category:
    | 'morning'
    | 'evening'
    | 'waking'
    | 'sleep'
    | 'home'
    | 'travel'
    | 'food'
    | 'mosque'
    | 'forgiveness'
    | 'protection'
    | 'gratitude'
    | 'salah'
    | 'purity'
    | 'worry'
    | 'sick'
    | 'daily'
    | 'quran';
  titleEn: string;
  titleBn: string;
  arabic: string;
  transliteration: string;
  translationEn: string;
  translationBn: string;
  source: string;
  count: number;
}

export interface NameOfAllah {
  number: number;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningBn: string;
  reflectionEn: string;
  reflectionBn: string;
}

export interface HadithItem {
  id: string;
  collection: 'bukhari' | 'muslim' | 'tirmidhi' | 'abudawud' | 'riyadh';
  collectionName: string;
  number: string;
  topic: string;
  narrator: string;
  arabic: string;
  translationEn: string;
  translationBn: string;
}

export type ActivePrayerAlert = {
  prayer: Exclude<PrayerName, 'sunrise'>;
  timeFormatted: string;
} | null;
