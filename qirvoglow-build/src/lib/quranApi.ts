import { getLanguageMeta } from '../data/i18n';
import { OFFLINE_QURAN } from '../data/offlineQuran';
import { RECITERS, getAudioUrl } from '../data/surahs';
import type { LanguageCode, QuranAyah, QuranWord } from '../types';

const CACHE_PREFIX = 'qg_surah_cache_v3_';

export interface LoadedSurahResult {
  ayahs: QuranAyah[];
  source: 'live' | 'cache' | 'offline';
}

function getCacheKey(surahNumber: number, lang: LanguageCode): string {
  return `${CACHE_PREFIX}${surahNumber}_${lang}`;
}

export function getCachedSurahCount(): number {
  if (typeof localStorage === 'undefined') return 0;
  let count = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(CACHE_PREFIX)) count++;
  }
  return count;
}

export function clearSurahCache(): void {
  if (typeof localStorage === 'undefined') return;
  const toDelete: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(CACHE_PREFIX)) toDelete.push(k);
  }
  toDelete.forEach((k) => localStorage.removeItem(k));
}


// Hafezi (Indo-Pak) display form, Sheikh's order 2026-12-21: the Uthmani
// round-circle sukun and small round-zero signs (۟ ۠) must not show — the
// printed Hafezi mushaf writes jazm as a small hook and has no round zeros.
// Display-only conversion: sukun U+0652 -> jazm U+06E1 (same reading),
// alef wasla -> alef, round-zero signs + rub margin mark hidden. The
// sajdah ۩ in the text is also stripped here, but the reader shows it
// back as a clear labeled chip at the sajdah ayah (mushafMarkers.ts).
// Letters and jer-jabor otherwise unchanged.
export function cleanAyahText(t: string): string {
  return t
    .replace(/[\uFEFF\u06DE\u06E9\u06DF\u06E0]/g, '')
    .replace(/\u0652/g, '\u06E1')
    .replace(/\u0671/g, '\u0627')
    .replace(/\s+/g, ' ')
    .trim();
}
// Bundled/AlQuran data prefixes Bismillah into ayah 1 of 112 surahs, while
// the reader header already shows it once — strip the prefix (incl. the
// 95/97 shadda variant) so it never doubles. Fatihah keeps it as ayah 1,
// Tawbah has none, 27:30 internal Bismillah untouched (only ayah 1).
const BISMILLAH_BARE = 'بسماللهالرحمنالرحيم';
function bareArabic(t: string): string {
  return t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\uFEFF]/g, '').replace(/\u0671/g, 'ا').replace(/\s+/g, '');
}
function stripBismillahPrefix(text: string): string {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length > 4 && bareArabic(tokens.slice(0, 4).join('')) === BISMILLAH_BARE) {
    return tokens.slice(4).join(' ');
  }
  return text;
}
function cleanAyah(a: QuranAyah): QuranAyah {
  const surah = parseInt((a.verseKey || '').split(':')[0], 10);
  const strip = a.number === 1 && surah !== 1 && surah !== 9;
  let words = (a.words || []).filter((w) => cleanAyahText(w.textUthmani));
  if (strip && words.length > 4 && bareArabic(words.slice(0, 4).map((w) => w.textUthmani).join('')) === BISMILLAH_BARE) {
    words = words.slice(4);
  }
  return {
    ...a,
    textUthmani: cleanAyahText(strip ? stripBismillahPrefix(a.textUthmani) : a.textUthmani),
    textIndopak: a.textIndopak ? cleanAyahText(strip ? stripBismillahPrefix(a.textIndopak) : a.textIndopak) : a.textIndopak,
    words: words.map((w) => ({ ...w, textUthmani: cleanAyahText(w.textUthmani), textIndopak: w.textIndopak ? cleanAyahText(w.textIndopak) : w.textIndopak })),
  };
}

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function buildOfflineSurah(surahNumber: number, lang: LanguageCode, reciterId: string): QuranAyah[] | null {
  const entries = OFFLINE_QURAN[surahNumber];
  if (!entries) return null;
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  return entries.map((e) => ({
    number: e.number,
    verseKey: e.verseKey,
    pageNumber: e.pageNumber,
    juzNumber: e.juzNumber,
    textUthmani: e.textUthmani,
    textIndopak: e.textIndopak,
    transliteration: e.transliteration,
    translation: e.translations[lang] || e.translations.en || '',
    tafsir: e.tafsirs[lang] || e.tafsirs.en || '',
    words: e.words,
    audioUrl: getAudioUrl(reciter, surahNumber, e.number),
  }));
}


let offlineBundle: Record<string, Array<[string,string,string,number,number,string?]>> | null = null;
let offlineBundlePromise: Promise<Record<string, Array<[string,string,string,number,number,string?]>> | null> | null = null;
/** Warm the bundled offline Quran in memory (during splash / hub mount)
 *  so a surah tap opens instantly with no network wait. */
export function preloadOfflineBundle(): void {
  if (offlineBundlePromise) return;
  offlineBundlePromise = fetch('/quran-offline.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((v) => { if (!v) offlineBundlePromise = null; else offlineBundle = v; return v; });
}
function rowsToAyahs(rows: Array<[string,string,string,number,number,string?]>, surahNumber: number, lang: LanguageCode, reciterId: string): QuranAyah[] {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  return rows.map((row, idx) => {
    const [ar, bn, en, page, juz, translit] = row;
    const tokens = ar.split(/\s+/).filter(Boolean);
    return {
      number: idx + 1,
      verseKey: `${surahNumber}:${idx + 1}`,
      pageNumber: page,
      juzNumber: juz,
      textUthmani: ar,
      translation: lang === 'bn' ? bn : en,
      transliteration: translit || '',
      words: tokens.map((tok, i) => ({ position: i + 1, textUthmani: tok, transliteration: '', meaningEn: '' })),
      audioUrl: getAudioUrl(reciter, surahNumber, idx + 1),
    };
  });
}
async function buildBundledOfflineSurah(surahNumber: number, lang: LanguageCode, reciterId: string): Promise<QuranAyah[] | null> {
  try {
    preloadOfflineBundle();
    const bundle = await offlineBundlePromise;
    const rows = bundle?.[String(surahNumber)];
    return rows && rows.length ? rowsToAyahs(rows, surahNumber, lang, reciterId) : null;
  } catch { return null; }
}

/** Whatever can be shown with no waiting at all: the saved copy, the
 *  already-parsed bundle, or the few short surahs built into the app. */
export function getInstantSurah(surahNumber: number, lang: LanguageCode, reciterId: string): LoadedSurahResult | null {
  try {
    const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
    const raw = localStorage.getItem(getCacheKey(surahNumber, lang));
    if (raw) {
      const parsed = JSON.parse(raw) as QuranAyah[];
      if (Array.isArray(parsed) && parsed.length) {
        return { ayahs: parsed.map((a) => cleanAyah({ ...a, audioUrl: getAudioUrl(reciter, surahNumber, a.number) })), source: 'cache' };
      }
    }
  } catch { /* ignore storage errors */ }
  const rows = offlineBundle?.[String(surahNumber)];
  if (rows && rows.length) return { ayahs: rowsToAyahs(rows, surahNumber, lang, reciterId).map(cleanAyah), source: 'offline' };
  const builtIn = buildOfflineSurah(surahNumber, lang, reciterId);
  return builtIn ? { ayahs: builtIn.map(cleanAyah), source: 'offline' } : null;
}


/** Live rich data (Quran.com, then AlQuran Cloud). Fills localStorage cache. */
async function fetchLiveSurah(
  surahNumber: number,
  lang: LanguageCode,
  reciterId: string
): Promise<LoadedSurahResult | null> {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const langMeta = getLanguageMeta(lang);
  // Try Quran.com v4 API (rich Uthmani + IndoPak + word-by-word + translation)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const url =
      `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}` +
      `?language=${lang === 'bn' ? 'bn' : 'en'}` +
      `&words=true` +
      `&word_fields=text_uthmani,text_indopak,transliteration,translation` +
      `&fields=text_uthmani,text_indopak,page_number,juz_number` +
      `&translations=${langMeta.quranComTranslationId}` +
      `&per_page=300`;

    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        verses?: Array<{
          verse_number: number;
          verse_key: string;
          page_number: number;
          juz_number: number;
          text_uthmani: string;
          text_indopak?: string;
          translations?: Array<{ text: string }>;
          words?: Array<{
            position: number;
            char_type_name: string;
            text_uthmani: string;
            text_indopak?: string;
            transliteration?: { text?: string };
            translation?: { text?: string };
          }>;
        }>;
      };

      const offlineEntries = OFFLINE_QURAN[surahNumber] || [];

      if (json.verses && json.verses.length > 0) {
        const ayahs: QuranAyah[] = json.verses.map((v) => {
          const offlineMatch = offlineEntries.find((o) => o.number === v.verse_number);
          const words: QuranWord[] = (v.words || [])
            .filter((w) => w.char_type_name === 'word')
            .map((w, idx) => {
              const offW = offlineMatch?.words[idx];
              return {
                position: w.position,
                textUthmani: w.text_uthmani,
                textIndopak: w.text_indopak || offW?.textIndopak,
                transliteration: w.transliteration?.text || offW?.transliteration || '',
                meaningEn: offW?.meaningEn || w.translation?.text || '',
                meaningBn: lang === 'bn' ? w.translation?.text || offW?.meaningBn : offW?.meaningBn,
                grammar: offW?.grammar,
              };
            });

          const rawTrans = v.translations?.[0]?.text || '';
          const translation =
            rawTrans ? stripHtml(rawTrans) : offlineMatch?.translations[lang] || offlineMatch?.translations.en || '';

          return {
            number: v.verse_number,
            verseKey: v.verse_key,
            pageNumber: v.page_number,
            juzNumber: v.juz_number,
            textUthmani: v.text_uthmani,
            textIndopak: v.text_indopak || offlineMatch?.textIndopak,
            translation,
            transliteration: offlineMatch?.transliteration || words.map((w) => w.transliteration).filter(Boolean).join(' '),
            words: words.length > 0 ? words : offlineMatch?.words || [],
            tafsir: offlineMatch?.tafsirs[lang] || offlineMatch?.tafsirs.en || '',
            audioUrl: getAudioUrl(reciter, surahNumber, v.verse_number),
          };
        });

        const bundledFill = await buildBundledOfflineSurah(surahNumber, lang, reciterId).catch(() => null);
        if (bundledFill) {
          ayahs.forEach((a, i) => {
            if (!a.translation) a.translation = bundledFill[i]?.translation || '';
            if (!a.transliteration) a.transliteration = bundledFill[i]?.transliteration || '';
          });
        }
        try {
          localStorage.setItem(getCacheKey(surahNumber, lang), JSON.stringify(ayahs));
        } catch {
          // ignore quota overflow
        }

        return { ayahs: ayahs.map(cleanAyah), source: 'live' };
      }
    }
  } catch {
    // fallback below
  }

  // Secondary fallback: AlQuran Cloud public API
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,${langMeta.alQuranEdition}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{
          ayahs: Array<{ numberInSurah: number; text: string; page: number; juz: number }>;
        }>;
      };
      const ar = json.data?.[0]?.ayahs || [];
      const tr = json.data?.[1]?.ayahs || [];
      if (ar.length > 0) {
        const ayahs: QuranAyah[] = ar.map((a, idx) => {
          const tokens = a.text.split(/\s+/).filter(Boolean);
          return {
            number: a.numberInSurah,
            verseKey: `${surahNumber}:${a.numberInSurah}`,
            pageNumber: a.page,
            juzNumber: a.juz,
            textUthmani: a.text,
            translation: tr[idx]?.text || (OFFLINE_QURAN[surahNumber] || []).find((o) => o.number === a.numberInSurah)?.translations[lang] || (OFFLINE_QURAN[surahNumber] || []).find((o) => o.number === a.numberInSurah)?.translations.en || '',
            transliteration: (OFFLINE_QURAN[surahNumber] || []).find((o) => o.number === a.numberInSurah)?.transliteration || '',
            words: tokens.map((tok, i) => ({
              position: i + 1,
              textUthmani: tok,
              transliteration: '',
              meaningEn: '',
            })),
            audioUrl: getAudioUrl(reciter, surahNumber, a.numberInSurah),
          };
        });
        try {
          localStorage.setItem(getCacheKey(surahNumber, lang), JSON.stringify(ayahs));
        } catch {
          // ignore quota
        }
        return { ayahs: ayahs.map(cleanAyah), source: 'live' };
      }
    }
  } catch {
    // fall back to bundled offline pack
  }

  return null;
}

/**
 * Offline-first loader for all 114 surahs:
 * 1. Returns cached version immediately when available for the selected language.
 * 2. Fetches live Uthmani + word-by-word + translation from Quran.com v4 public API.
 * 3. Falls back cleanly to AlQuran Cloud or bundled offline pack on network failure.
 */
export async function loadSurahData(
  surahNumber: number,
  lang: LanguageCode,
  reciterId: string,
  onLiveUpdate?: (res: LoadedSurahResult) => void
): Promise<LoadedSurahResult> {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const langMeta = getLanguageMeta(lang);

  // Check localStorage cache first for instant offline load
  try {
    const raw = localStorage.getItem(getCacheKey(surahNumber, lang));
    if (raw) {
      const parsed = JSON.parse(raw) as QuranAyah[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          ayahs: parsed.map((a) => cleanAyah({
            ...a,
            audioUrl: getAudioUrl(reciter, surahNumber, a.number),
          })),
          source: 'cache',
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  // Instant open (Sheikh 2026-12-21): bundled offline Quran first, always.
  // Waiting for the network made every surah tap feel delayed. Rich live
  // data (word meanings / other-language translation) loads in the
  // background, fills the cache, and is handed to onLiveUpdate if given.
  const bundled = await buildBundledOfflineSurah(surahNumber, lang, reciterId);
  if (bundled) {
    if (typeof navigator === 'undefined' || navigator.onLine) {
      fetchLiveSurah(surahNumber, lang, reciterId)
        .then((live) => { if (live && onLiveUpdate) onLiveUpdate(live); })
        .catch(() => {});
    }
    return { ayahs: bundled.map(cleanAyah), source: 'offline' };
  }

  const live = await fetchLiveSurah(surahNumber, lang, reciterId);
  if (live) return live;

  const bundled2 = await buildBundledOfflineSurah(surahNumber, lang, reciterId);
  if (bundled2) return { ayahs: bundled2.map(cleanAyah), source: 'offline' };
  const offline = buildOfflineSurah(surahNumber, lang, reciterId);
  if (offline) {
    return { ayahs: offline.map(cleanAyah), source: 'offline' };
  }

  return { ayahs: [], source: 'offline' };
}

/**
 * Load Tafsir for a specific ayah on demand from Quran.com v4 API with offline fallback.
 */
export async function loadAyahTafsir(
  surahNumber: number,
  ayahNumber: number,
  lang: LanguageCode
): Promise<string> {
  const offline = OFFLINE_QURAN[surahNumber]?.find((e) => e.number === ayahNumber);
  const langMeta = getLanguageMeta(lang);

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `https://api.quran.com/api/v4/tafsirs/${langMeta.quranComTafsirId}/by_ayah/${surahNumber}:${ayahNumber}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { tafsir?: { text?: string } };
      if (json.tafsir?.text) {
        return stripHtml(json.tafsir.text);
      }
    }
  } catch {
    // fall back to bundled tafsir
  }

  if (offline?.tafsirs[lang]) return offline.tafsirs[lang]!;
  if (offline?.tafsirs.en) return offline.tafsirs.en;
  return lang === 'bn' ? 'এই আয়াতের পূর্ণ তাফসীরের জন্য একবার ইন্টারনেটে যুক্ত হোন। মূল সূরাগুলোর তাফসীর অফলাইনেই আছে।' : 'Connect to the internet once to load full Tafsir for this verse. Core surahs include bundled English and Bengali tafsir offline.';
}
