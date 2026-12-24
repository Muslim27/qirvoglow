import { useCallback, useEffect, useState } from 'react';
import type {
  AppSettings,
  AyahNote,
  Bookmark,
  DhikrHistoryEntry,
  LastRead,
  UserProgress,
} from '../types';

function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const KEYS = {
  settings: 'qg_settings_v1',
  bookmarks: 'qg_bookmarks_v1',
  notes: 'qg_notes_v1',
  lastRead: 'qg_last_read_v1',
  progress: 'qg_progress_v1',
  hasLaunched: 'qg_has_launched_v1',
};

/** First-run city: match the phone's time zone to a preset (GPS refines it later). */
function cityFromTimeZone(): string {
  const map: Record<string, string> = { 'Asia/Riyadh': 'makkah', 'Europe/Istanbul': 'istanbul', 'Europe/London': 'london', 'America/New_York': 'newyork', 'Asia/Jakarta': 'jakarta', 'Asia/Kuala_Lumpur': 'kualalumpur', 'Africa/Cairo': 'cairo', 'Asia/Karachi': 'karachi', 'Asia/Kolkata': 'delhi', 'Asia/Calcutta': 'delhi', 'Europe/Paris': 'paris', 'Europe/Madrid': 'madrid', 'Europe/Moscow': 'moscow', 'Asia/Dubai': 'dubai', 'Asia/Tokyo': 'tokyo' };
  try { return map[Intl.DateTimeFormat().resolvedOptions().timeZone] || 'dhaka'; } catch { return 'dhaka'; }
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'daylight',
  readerTheme: 'white',
  script: 'uthmani',
  arabicFontSize: 30,
  showTranslation: true,
  showTransliteration: false,
  showTajweed: false,
  wordGlowEnabled: true,
  reciterId: 'alafasy',
  playbackSpeed: 1,
  use24Hour: false,
  calcMethod: 'Karachi',
  asrSchool: 'hanafi',
  cityId: cityFromTimeZone(),
  customLat: null,
  customLng: null,
  customCityName: null,
  adhanSound: 'makkah',
  prayerAdhan: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  fajrAlarmEnabled: false,
  fajrAlarmTime: '05:00',
  fajrChallenge: 'math',
  dailyAyahTime: '08:00',
  dailyHadithTime: '20:00',
  dailyAyahEnabled: true,
  dailyHadithEnabled: true,
  hijriAdjustment: 0,
  highContrast: false,
  largeUiText: false,
  onboardingCompleted: false,
};

export const DEFAULT_PROGRESS: UserProgress = {
  readingStreak: 1,
  lastReadDate: localDateKey(),
  ayahsReadToday: 0,
  totalAyahsRead: 0,
  fajrStreak: 0,
  lastFajrDate: '',
  gems: 15,
  namesQuizBest: 0,
  namesQuizAnswered: 0,
  fastedDays: [],
  adhkarCompletedCounts: {},
  favoriteDuas: ['m1', 'gr1'],
  bookmarkedHadiths: ['b1'],
  dhikrHistory: [],
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (typeof fallback === 'object' && fallback !== null && !Array.isArray(fallback)) {
      return { ...fallback, ...parsed };
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function readSettings(): AppSettings {
  const settings = readJson(KEYS.settings, DEFAULT_SETTINGS);
  // Fresh installs (and any damaged/unknown saved value) always start in
  // Day Light. A theme the user explicitly chose later is preserved.
  if (!['dark', 'amoled', 'light', 'daylight'].includes(settings.theme)) {
    return { ...settings, theme: 'daylight' };
  }
  return settings;
}

export function useAppState() {
  const [settings, setSettings] = useState<AppSettings>(readSettings);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => readJson(KEYS.bookmarks, []));
  const [notes, setNotes] = useState<AyahNote[]>(() => readJson(KEYS.notes, []));
  const [lastRead, setLastRead] = useState<LastRead | null>(() =>
    readJson<LastRead | null>(KEYS.lastRead, {
      surah: 1,
      ayah: 1,
      page: 1,
      surahName: 'Al-Fatihah',
      surahArabic: 'الفاتحة',
      updatedAt: Date.now(),
    })
  );
  const [progress, setProgress] = useState<UserProgress>(() => readJson(KEYS.progress, DEFAULT_PROGRESS));

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch { /* ignore */ }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch { /* ignore */ }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.notes, JSON.stringify(notes));
    } catch { /* ignore */ }
  }, [notes]);

  useEffect(() => {
    try {
      if (lastRead) localStorage.setItem(KEYS.lastRead, JSON.stringify(lastRead));
    } catch { /* ignore */ }
  }, [lastRead]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.progress, JSON.stringify(progress));
    } catch { /* ignore */ }
  }, [progress]);

  // Apply theme, RTL, and accessibility classes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', settings.theme === 'daylight' ? 'light' : settings.theme);
    html.classList.toggle('qg-daylight', settings.theme === 'daylight');
    if (settings.theme === 'light' || settings.theme === 'daylight') {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }
    html.dir = settings.language === 'ur' || settings.language === 'ar' ? 'rtl' : 'ltr';
    html.lang = settings.language;
    html.style.fontSize = settings.largeUiText ? '17.5px' : '16px';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'daylight' ? '#ffffff' : settings.theme === 'light' ? '#f6f2e8' : settings.theme === 'amoled' ? '#000000' : '#041410'
      );
    }
  }, [settings.theme, settings.language, settings.largeUiText]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleBookmark = useCallback((entry: Omit<Bookmark, 'createdAt'>) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === entry.id);
      if (exists) return prev.filter((b) => b.id !== entry.id);
      return [{ ...entry, createdAt: Date.now() }, ...prev];
    });
  }, []);

  const saveNote = useCallback((surah: number, ayah: number, text: string) => {
    const id = `${surah}:${ayah}`;
    setNotes((prev) => {
      if (!text.trim()) return prev.filter((n) => n.id !== id);
      const rest = prev.filter((n) => n.id !== id);
      return [{ id, surah, ayah, text: text.trim(), updatedAt: Date.now() }, ...rest];
    });
  }, []);

  const recordReading = useCallback((read: Omit<LastRead, 'updatedAt'>) => {
    setLastRead({ ...read, updatedAt: Date.now() });
    const today = localDateKey();
    setProgress((prev) => {
      const isNewDay = prev.lastReadDate !== today;
      const yesterday = localDateKey(new Date(Date.now() - 86400000));
      const nextStreak = isNewDay
        ? prev.lastReadDate === yesterday
          ? prev.readingStreak + 1
          : 1
        : Math.max(1, prev.readingStreak);
      return {
        ...prev,
        lastReadDate: today,
        readingStreak: nextStreak,
        ayahsReadToday: isNewDay ? 1 : prev.ayahsReadToday + 1,
        totalAyahsRead: prev.totalAyahsRead + 1,
      };
    });
  }, []);

  const addDhikrHistory = useCallback((entry: Omit<DhikrHistoryEntry, 'id' | 'completedAt'>) => {
    setProgress((prev) => ({
      ...prev,
      gems: prev.gems + 5,
      dhikrHistory: [
        { ...entry, id: `${Date.now()}`, completedAt: Date.now() },
        ...prev.dhikrHistory.slice(0, 29),
      ],
    }));
  }, []);

  const recordFajrWake = useCallback(() => {
    const today = localDateKey();
    setProgress((prev) => {
      if (prev.lastFajrDate === today) return prev;
      const yesterday = localDateKey(new Date(Date.now() - 86400000));
      const streak = prev.lastFajrDate === yesterday ? prev.fajrStreak + 1 : 1;
      return {
        ...prev,
        fajrStreak: streak,
        lastFajrDate: today,
        gems: prev.gems + 20,
      };
    });
  }, []);

  const toggleFavoriteDua = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      favoriteDuas: prev.favoriteDuas.includes(id)
        ? prev.favoriteDuas.filter((d) => d !== id)
        : [...prev.favoriteDuas, id],
    }));
  }, []);

  const toggleBookmarkHadith = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      bookmarkedHadiths: prev.bookmarkedHadiths.includes(id)
        ? prev.bookmarkedHadiths.filter((h) => h !== id)
        : [...prev.bookmarkedHadiths, id],
    }));
  }, []);

  const incrementAdhkarCount = useCallback((id: string, target: number) => {
    setProgress((prev) => {
      const current = prev.adhkarCompletedCounts[id] || 0;
      const next = current >= target ? 0 : current + 1;
      return {
        ...prev,
        adhkarCompletedCounts: { ...prev.adhkarCompletedCounts, [id]: next },
        gems: next === target ? prev.gems + 3 : prev.gems,
      };
    });
  }, []);

  const toggleFastedDay = useCallback((dateKey: string) => {
    setProgress((prev) => ({
      ...prev,
      fastedDays: prev.fastedDays.includes(dateKey)
        ? prev.fastedDays.filter((d) => d !== dateKey)
        : [...prev.fastedDays, dateKey],
    }));
  }, []);

  const recordQuizResult = useCallback((correct: boolean, streakScore: number) => {
    setProgress((prev) => ({
      ...prev,
      namesQuizAnswered: prev.namesQuizAnswered + 1,
      namesQuizBest: Math.max(prev.namesQuizBest, streakScore),
      gems: correct ? prev.gems + 2 : prev.gems,
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    const payload = {
      app: 'QirvoGlow',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      bookmarks,
      notes,
      lastRead,
      progress,
    };
    return JSON.stringify(payload, null, 2);
  }, [settings, bookmarks, notes, lastRead, progress]);

  const importBackupJson = useCallback((raw: string): boolean => {
    try {
      const data = JSON.parse(raw) as {
        settings?: Partial<AppSettings>;
        bookmarks?: Bookmark[];
        notes?: AyahNote[];
        lastRead?: LastRead | null;
        progress?: Partial<UserProgress>;
      };
      if (data.settings) setSettings((p) => ({ ...p, ...data.settings }));
      if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);
      if (Array.isArray(data.notes)) setNotes(data.notes);
      if (data.lastRead) setLastRead(data.lastRead);
      if (data.progress) setProgress((p) => ({ ...p, ...data.progress }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const hasLaunchedBefore =
    typeof localStorage !== 'undefined' && localStorage.getItem(KEYS.hasLaunched) === '1';

  const markLaunched = useCallback(() => {
    try {
      localStorage.setItem(KEYS.hasLaunched, '1');
    } catch { /* ignore */ }
  }, []);

  return {
    settings,
    updateSettings,
    bookmarks,
    toggleBookmark,
    notes,
    saveNote,
    lastRead,
    recordReading,
    progress,
    addDhikrHistory,
    recordFajrWake,
    toggleFavoriteDua,
    toggleBookmarkHadith,
    incrementAdhkarCount,
    toggleFastedDay,
    recordQuizResult,
    exportBackupJson,
    importBackupJson,
    hasLaunchedBefore,
    markLaunched,
  };
}
