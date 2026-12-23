import type { LanguageCode } from '../types';

// Mushaf structural markers (Sheikh's order 2026-12-22: sajdah must show
// clearly — e.g. Al-Alaq 96:19 — plus manzil and ruku markers).
// Sources: sajdah ayahs verified against the bundled offline Quran
// (public/quran-offline.json carries ۩ at exactly these 15 ayahs);
// manzil/ruku boundaries from Tanzil Quran metadata v1.0
// (quran-data.js, CC BY 3.0): 7 manzils, 557 rukus (per-surah counts
// in Tanzil's sura table sum to 557 and match the starts below).
// Markers are UI additions only — Arabic text is never edited.

/** Ayahs after which a sajdah tilawah is performed (15, mushaf/Tanzil). */
export const SAJDAH_AYAHS: ReadonlySet<string> = new Set([
  '7:206', '13:15', '16:50', '17:109', '19:58',
  '22:18', '22:77', '25:60', '27:26', '32:15',
  '38:24', '41:38', '53:62', '84:21', '96:19',
]);

/** Manzil number by the surah it starts at (always ayah 1). */
export const MANZIL_START_SURAH: Readonly<Record<number, number>> = {
  1: 1, 5: 2, 10: 3, 17: 4, 26: 5, 37: 6, 50: 7,
};

/** Ruku start ayahs per surah (Tanzil metadata). A ruku ends at the ayah
 *  before the next start, or at the surah's last ayah. */
export const RUKU_STARTS: Readonly<Record<number, readonly number[]>> = {
  1: [1],
  2: [1, 8, 21, 30, 40, 47, 60, 62, 72, 83, 87, 97, 104, 113, 122, 130, 142, 148, 153, 164, 168, 177, 183, 189, 197, 211, 217, 222, 229, 232, 236, 243, 249, 254, 258, 261, 267, 274, 282, 284],
  3: [1, 10, 21, 31, 42, 55, 64, 72, 81, 92, 102, 110, 121, 130, 144, 149, 156, 172, 181, 190],
  4: [1, 11, 15, 23, 26, 34, 43, 51, 60, 71, 77, 88, 92, 97, 101, 105, 113, 116, 127, 135, 142, 153, 163, 172],
  5: [1, 6, 12, 20, 27, 35, 44, 51, 57, 67, 78, 87, 94, 101, 109, 116],
  6: [1, 11, 21, 31, 42, 51, 56, 61, 71, 83, 91, 95, 101, 111, 122, 130, 141, 145, 151, 155],
  7: [1, 11, 26, 32, 40, 48, 54, 59, 65, 73, 85, 94, 100, 109, 127, 130, 142, 148, 152, 158, 163, 172, 182, 189],
  8: [1, 11, 20, 29, 38, 45, 49, 59, 65, 70],
  9: [1, 7, 17, 25, 30, 38, 43, 60, 67, 73, 81, 90, 100, 111, 119, 123],
  10: [1, 11, 21, 31, 41, 54, 61, 71, 83, 93, 104],
  11: [1, 9, 25, 36, 50, 61, 69, 84, 96, 110],
  12: [1, 7, 21, 30, 36, 43, 50, 58, 64, 70, 79, 87],
  13: [1, 8, 19, 27, 32, 38],
  14: [1, 7, 13, 22, 28, 35, 42],
  15: [1, 16, 26, 45, 61, 80],
  16: [1, 10, 22, 26, 35, 41, 51, 61, 66, 71, 77, 84, 90, 101, 111, 120],
  17: [1, 11, 23, 31, 41, 53, 61, 71, 78, 85, 94, 101],
  18: [1, 13, 18, 23, 32, 45, 50, 54, 60, 71, 83, 102],
  19: [1, 16, 41, 51, 66, 83],
  20: [1, 25, 55, 77, 90, 105, 116, 129],
  21: [1, 11, 30, 42, 51, 76, 94],
  22: [1, 11, 23, 26, 34, 39, 49, 58, 65, 73],
  23: [1, 23, 33, 51, 78, 93],
  24: [1, 11, 21, 27, 35, 41, 51, 58, 62],
  25: [1, 10, 21, 35, 45, 61],
  26: [1, 10, 34, 53, 70, 105, 123, 141, 160, 176, 192],
  27: [1, 15, 32, 45, 59, 67, 83],
  28: [1, 14, 22, 29, 43, 51, 61, 76, 85],
  29: [1, 14, 23, 31, 45, 52, 64],
  30: [1, 11, 20, 28, 41, 54],
  31: [1, 12, 20],
  32: [1, 12, 23],
  33: [1, 9, 21, 28, 35, 41, 53, 59, 69],
  34: [1, 10, 22, 31, 37, 46],
  35: [1, 8, 15, 27, 38],
  36: [1, 13, 33, 51, 68],
  37: [1, 22, 75, 114, 139],
  38: [1, 15, 27, 41, 65],
  39: [1, 10, 22, 32, 42, 53, 64, 71],
  40: [1, 10, 21, 28, 38, 51, 61, 69, 79],
  41: [1, 9, 19, 26, 33, 45],
  42: [1, 10, 20, 30, 44],
  43: [1, 16, 26, 36, 46, 57, 68],
  44: [1, 30, 43],
  45: [1, 12, 22, 27],
  46: [1, 11, 21, 27],
  47: [1, 12, 20, 29],
  48: [1, 11, 18, 27],
  49: [1, 11],
  50: [1, 16, 30],
  51: [1, 24, 47],
  52: [1, 29],
  53: [1, 26, 33],
  54: [1, 23, 41],
  55: [1, 26, 46],
  56: [1, 39, 75],
  57: [1, 11, 20, 26],
  58: [1, 7, 14],
  59: [1, 11, 18],
  60: [1, 7],
  61: [1, 10],
  62: [1, 9],
  63: [1, 9],
  64: [1, 11],
  65: [1, 8],
  66: [1, 8],
  67: [1, 15],
  68: [1, 34],
  69: [1, 38],
  70: [1, 36],
  71: [1, 21],
  72: [1, 20],
  73: [1, 20],
  74: [1, 32],
  75: [1, 31],
  76: [1, 23],
  77: [1, 41],
  78: [1, 31],
  79: [1, 27],
  80: [1], 81: [1], 82: [1], 83: [1], 84: [1], 85: [1], 86: [1],
  87: [1], 88: [1], 89: [1], 90: [1], 91: [1], 92: [1], 93: [1],
  94: [1], 95: [1], 96: [1], 97: [1], 98: [1], 99: [1], 100: [1],
  101: [1], 102: [1], 103: [1], 104: [1], 105: [1], 106: [1],
  107: [1], 108: [1], 109: [1], 110: [1], 111: [1], 112: [1],
  113: [1], 114: [1],
};

/** Ruku number (within the surah) ending at this ayah, or null. */
export function rukuEndingAt(surah: number, ayah: number, ayahCount: number): number | null {
  const starts = RUKU_STARTS[surah];
  if (!starts || starts.length === 0) return null;
  if (ayah >= ayahCount) return starts.length;
  const next = starts.findIndex((s) => s > ayah);
  if (next > 0 && starts[next] === ayah + 1) return next;
  return null;
}

export const MARKER_LABELS: Record<'sajdah' | 'manzil' | 'ruku', Record<LanguageCode, string>> = {
  sajdah: {
    en: 'Sajdah', bn: 'সিজদা', ru: 'Саджда', es: 'Suyud', ur: 'سجدہ',
    hi: 'सजदा', id: 'Sujud', tr: 'Secde', fr: 'Sujud', ms: 'Sujud', ar: 'سجدة',
  },
  manzil: {
    en: 'Manzil', bn: 'মঞ্জিল', ru: 'Манзиль', es: 'Manzil', ur: 'منزل',
    hi: 'मंज़िल', id: 'Manzil', tr: 'Menzil', fr: 'Manzil', ms: 'Manzil', ar: 'منزل',
  },
  ruku: {
    en: 'Ruku', bn: 'রুকু', ru: 'Руку', es: 'Ruku', ur: 'رکوع',
    hi: 'रुकू', id: 'Ruku', tr: 'Rükû', fr: 'Ruku', ms: 'Ruku', ar: 'ركوع',
  },
};
