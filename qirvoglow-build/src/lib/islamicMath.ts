/**
 * Pure astronomical & Islamic calculation engine (zero DOM / network dependencies).
 * Powers offline-first Prayer Times, Qibla bearing & geodesic path, Hijri calendar,
 * Ramadan Sehri/Iftar, Zakat calculation, Audio word-glow timing, and Tajweed tagging.
 */

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

export type CalcMethodId =
  | 'MWL'
  | 'ISNA'
  | 'Egypt'
  | 'Makkah'
  | 'Karachi'
  | 'Tehran'
  | 'Singapore';

export type AsrSchool = 'shafi' | 'hanafi';

export interface CalcMethodConfig {
  id: CalcMethodId;
  name: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutes?: number;
  maghribAngle?: number;
  maghribMinutes?: number;
}

export const CALC_METHODS: Record<CalcMethodId, CalcMethodConfig> = {
  MWL: { id: 'MWL', name: 'Muslim World League', fajrAngle: 18, ishaAngle: 17 },
  ISNA: { id: 'ISNA', name: 'ISNA (North America)', fajrAngle: 15, ishaAngle: 15 },
  Egypt: { id: 'Egypt', name: 'Egyptian General Authority', fajrAngle: 19.5, ishaAngle: 17.5 },
  Makkah: { id: 'Makkah', name: 'Umm Al-Qura (Makkah)', fajrAngle: 18.5, ishaMinutes: 90 },
  Karachi: { id: 'Karachi', name: 'Univ. of Islamic Sciences (Karachi)', fajrAngle: 18, ishaAngle: 18 },
  Tehran: { id: 'Tehran', name: 'Tehran (Geophysics)', fajrAngle: 17.7, ishaAngle: 14, maghribAngle: 4.5 },
  Singapore: { id: 'Singapore', name: 'MUIS (Singapore / SE Asia)', fajrAngle: 20, ishaAngle: 18 },
};

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimesResult {
  fajr: number; // hours from local midnight (0..24)
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  sehriEnd: number; // ~10 min before Fajr (caution margin)
}

export interface NextPrayerInfo {
  name: Exclude<PrayerName, 'sunrise'>;
  timeHours: number;
  secondsRemaining: number;
  formattedCountdown: string;
  isTomorrow: boolean;
}

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  timezoneOffset: number;
  bnLabel?: string; // hours from UTC
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', lat: 23.8103, lng: 90.4125, timezoneOffset: 6, bnLabel: 'ঢাকা, বাংলাদেশ' },
  { id: 'makkah', name: 'Makkah', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262, timezoneOffset: 3, bnLabel: 'মক্কা, সৌদি আরব' },
  { id: 'madinah', name: 'Madinah', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6112, timezoneOffset: 3, bnLabel: 'মদিনা, সৌদি আরব' },
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784, timezoneOffset: 3, bnLabel: 'ইস্তাম্বুল, তুরস্ক' },
  { id: 'london', name: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276, timezoneOffset: 0, bnLabel: 'লন্ডন, যুক্তরাজ্য' },
  { id: 'newyork', name: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, timezoneOffset: -5, bnLabel: 'নিউ ইয়র্ক, যুক্তরাষ্ট্র' },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456, timezoneOffset: 7, bnLabel: 'জাকার্তা, ইন্দোনেশিয়া' },
  { id: 'kualalumpur', name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.139, lng: 101.6869, timezoneOffset: 8, bnLabel: 'কুয়ালালামপুর, মালয়েশিয়া' },
  { id: 'cairo', name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357, timezoneOffset: 2, bnLabel: 'কায়রো, মিশর' },
  { id: 'karachi', name: 'Karachi', country: 'Pakistan', lat: 24.8607, lng: 67.0011, timezoneOffset: 5, bnLabel: 'করাচি, পাকিস্তান' },
  { id: 'delhi', name: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209, timezoneOffset: 5.5, bnLabel: 'নয়াদিল্লি, ভারত' },
  { id: 'paris', name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, timezoneOffset: 1, bnLabel: 'প্যারিস, ফ্রান্স' },
  { id: 'madrid', name: 'Madrid', country: 'Spain', lat: 40.4168, lng: -3.7038, timezoneOffset: 1, bnLabel: 'মাদ্রিদ, স্পেন' },
  { id: 'moscow', name: 'Moscow', country: 'Russia', lat: 55.7558, lng: 37.6173, timezoneOffset: 3, bnLabel: 'মস্কো, রাশিয়া' },
  { id: 'dubai', name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708, timezoneOffset: 4, bnLabel: 'দুবাই, সংযুক্ত আরব আমিরাত' },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, timezoneOffset: 9, bnLabel: 'টোকিও, জাপান' },
];

const degToRad = (d: number) => (d * Math.PI) / 180;
const radToDeg = (r: number) => (r * 180) / Math.PI;
const fixAngle = (a: number) => ((a % 360) + 360) % 360;
const fixHour = (h: number) => ((h % 24) + 24) % 24;

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(degToRad(g)) + 0.02 * Math.sin(degToRad(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = radToDeg(Math.atan2(Math.cos(degToRad(e)) * Math.sin(degToRad(L)), Math.cos(degToRad(L)))) / 15;
  const eqTime = q / 15 - fixHour(RA);
  const declination = radToDeg(Math.asin(Math.sin(degToRad(e)) * Math.sin(degToRad(L))));
  return { declination, eqTime };
}

function computeHourAngle(lat: number, decl: number, angleDeg: number): number | null {
  const term =
    (-Math.sin(degToRad(angleDeg)) - Math.sin(degToRad(lat)) * Math.sin(degToRad(decl))) /
    (Math.cos(degToRad(lat)) * Math.cos(degToRad(decl)));
  if (term > 1 || term < -1) return null;
  return radToDeg(Math.acos(term)) / 15;
}

function computeAsrHourAngle(lat: number, decl: number, shadowFactor: number): number {
  const angle = -radToDeg(Math.atan(1 / (shadowFactor + Math.tan(degToRad(Math.abs(lat - decl))))));
  const ha = computeHourAngle(lat, decl, angle);
  return ha ?? 3.5;
}

export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  timezoneOffsetHours: number,
  methodId: CalcMethodId = 'MWL',
  asrSchool: AsrSchool = 'shafi'
): PrayerTimesResult {
  const method = CALC_METHODS[methodId] ?? CALC_METHODS.MWL;
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { declination, eqTime } = sunPosition(jd + 0.5);

  const midDay = fixHour(12 + timezoneOffsetHours - lng / 15 - eqTime);
  const sunriseHa = computeHourAngle(lat, declination, 0.833) ?? 6;
  const sunrise = fixHour(midDay - sunriseHa);
  const maghribDefault = fixHour(midDay + sunriseHa);

  const fajrHa = computeHourAngle(lat, declination, method.fajrAngle);
  // High-latitude fallback (1/7 night rule)
  const fajr = fajrHa !== null ? fixHour(midDay - fajrHa) : fixHour(sunrise - 1.5);

  const shadowFactor = asrSchool === 'hanafi' ? 2 : 1;
  const asrHa = computeAsrHourAngle(lat, declination, shadowFactor);
  const asr = fixHour(midDay + asrHa);

  let maghrib = maghribDefault;
  if (method.maghribAngle !== undefined) {
    const mHa = computeHourAngle(lat, declination, method.maghribAngle);
    if (mHa !== null) maghrib = fixHour(midDay + mHa);
  } else if (method.maghribMinutes !== undefined) {
    maghrib = fixHour(maghribDefault + method.maghribMinutes / 60);
  }

  let isha: number;
  if (method.ishaMinutes !== undefined) {
    isha = fixHour(maghrib + method.ishaMinutes / 60);
  } else {
    const ishaHa = computeHourAngle(lat, declination, method.ishaAngle ?? 17);
    isha = ishaHa !== null ? fixHour(midDay + ishaHa) : fixHour(maghrib + 1.5);
  }

  return {
    fajr,
    sunrise,
    dhuhr: fixHour(midDay + 1 / 60), // 1-minute safety after zenith
    asr,
    maghrib,
    isha,
    sehriEnd: fixHour(fajr - 10 / 60),
  };
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export function bnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}
export function localizeDigits(value: string | number, lang?: string): string {
  return lang === 'bn' ? bnDigits(value) : String(value);
}

export function formatPrayerHour(hours: number, use24Hour = false, lang?: string): string {
  const totalMinutes = Math.round(fixHour(hours) * 60) % 1440;
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const mm = String(m).padStart(2, '0');
  if (use24Hour) return localizeDigits(`${String(h24).padStart(2, '0')}:${mm}`, lang);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  if (lang === 'bn') return bnDigits(`${h12}:${mm}`) + (h24 >= 12 ? ' PM' : ' AM');
  const period = h24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${mm} ${period}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getNextPrayer(times: PrayerTimesResult, nowHoursDecimal: number): NextPrayerInfo {
  const order: Array<{ name: Exclude<PrayerName, 'sunrise'>; time: number }> = [
    { name: 'fajr', time: times.fajr },
    { name: 'dhuhr', time: times.dhuhr },
    { name: 'asr', time: times.asr },
    { name: 'maghrib', time: times.maghrib },
    { name: 'isha', time: times.isha },
  ];

  for (const item of order) {
    if (item.time > nowHoursDecimal) {
      const secs = (item.time - nowHoursDecimal) * 3600;
      return {
        name: item.name,
        timeHours: item.time,
        secondsRemaining: Math.round(secs),
        formattedCountdown: formatCountdown(secs),
        isTomorrow: false,
      };
    }
  }

  // Wrap to tomorrow's Fajr
  const secs = (24 - nowHoursDecimal + times.fajr) * 3600;
  return {
    name: 'fajr',
    timeHours: times.fajr,
    secondsRemaining: Math.round(secs),
    formattedCountdown: formatCountdown(secs),
    isTomorrow: true,
  };
}

/**
 * Exact Qibla initial bearing clockwise from True North (0°–360°).
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = degToRad(lat);
  const phi2 = degToRad(KAABA_LAT);
  const dLambda = degToRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);
  return fixAngle(radToDeg(Math.atan2(y, x)));
}

/**
 * Great-circle Haversine distance to the Kaaba in kilometers.
 */
export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = degToRad(KAABA_LAT - lat);
  const dLng = degToRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(degToRad(lat)) * Math.cos(degToRad(KAABA_LAT)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Compute intermediate lat/lng points along the great-circle path to the Kaaba
 * for plotting an accurate geodesic arc on the Qibla world map.
 */
export function getGreatCirclePoints(
  lat: number,
  lng: number,
  segments = 36
): Array<{ lat: number; lng: number }> {
  const p1 = degToRad(lat);
  const l1 = degToRad(lng);
  const p2 = degToRad(KAABA_LAT);
  const l2 = degToRad(KAABA_LNG);

  const cosD = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1);
  const d = Math.acos(Math.max(-1, Math.min(1, cosD)));
  if (d < 0.0001) return [{ lat, lng }, { lat: KAABA_LAT, lng: KAABA_LNG }];

  const pts: Array<{ lat: number; lng: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    pts.push({
      lat: radToDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
      lng: radToDeg(Math.atan2(y, x)),
    });
  }
  return pts;
}

export interface HijriDate {
  day: number;
  month: number; // 1..12
  year: number;
  monthName: string;
  isRamadan: boolean;
}

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qadah',
  'Dhu al-Hijjah',
];

export const HIJRI_MONTHS_BN = [
  'মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি',
  'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ',
];

export const BENGALI_MONTHS_BN = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র',
];
export const BENGALI_MONTHS_EN = [
  'Boishakh', 'Jaistha', 'Ashar', 'Shrabon', 'Bhadro', 'Ashwin',
  'Kartik', 'Agrahayon', 'Poush', 'Magh', 'Falgun', 'Choitro',
];

/**
 * Bangladesh (Bangla Academy, 2019 revision) civil Bengali date:
 * 1 Boishakh = 14 April; Boishakh–Ashwin 31 days, Kartik–Magh 30,
 * Falgun 29 (30 when the February inside it is a leap February), Choitro 30.
 */
export function gregorianToBengali(date: Date): { day: number; month: number; year: number; monthNameBn: string; monthNameEn: string } {
  const y = date.getFullYear();
  const startThisYear = new Date(y, 3, 14);
  const baseYear = date >= startThisYear ? y : y - 1;
  const start = new Date(baseYear, 3, 14);
  let remaining = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - start.getTime()) / 86400000);
  const febLeap = ((baseYear + 1) % 4 === 0 && (baseYear + 1) % 100 !== 0) || (baseYear + 1) % 400 === 0;
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, febLeap ? 30 : 29, 30];
  let month = 0;
  while (remaining >= lengths[month]) { remaining -= lengths[month]; month++; }
  return {
    day: remaining + 1,
    month: month + 1,
    year: baseYear - 593,
    monthNameBn: BENGALI_MONTHS_BN[month],
    monthNameEn: BENGALI_MONTHS_EN[month],
  };
}

/**
 * Kuwaiti astronomical tabular Gregorian -> Hijri conversion.
 */
export function gregorianToHijri(date: Date, dayAdjustment = 0): HijriDate {
  const adjusted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayAdjustment);
  let day = adjusted.getDate();
  let month = adjusted.getMonth();
  let year = adjusted.getFullYear();
  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582 && (m > 10 || (m === 10 && day > 4))) b = -10;

  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;

  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;
  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const iy = 30 * cyc + j;
  z = z - Math.floor(j * iyear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = z - Math.floor(29.5001 * im - 29);

  return {
    day: Math.max(1, Math.min(30, Math.floor(id))),
    month: Math.max(1, Math.min(12, im)),
    year: iy,
    monthName: HIJRI_MONTHS[Math.max(0, Math.min(11, im - 1))],
    isRamadan: im === 9,
  };
}

export interface ZakatInputs {
  cash: number;
  bankSavings: number;
  goldValue: number;
  silverValue: number;
  investments: number;
  businessInventory: number;
  receivables: number;
  debtsDue: number;
  goldPricePerGram: number;
  silverPricePerGram: number;
  standard: 'gold' | 'silver';
}

export interface ZakatResult {
  totalAssets: number;
  deductibleDebts: number;
  netZakatableWealth: number;
  nisabThreshold: number;
  isEligible: boolean;
  zakatDue: number;
}

export const GOLD_NISAB_GRAMS = 87.48;
export const SILVER_NISAB_GRAMS = 612.36;

export function calculateZakat(input: ZakatInputs): ZakatResult {
  const totalAssets = Math.max(
    0,
    (input.cash || 0) +
      (input.bankSavings || 0) +
      (input.goldValue || 0) +
      (input.silverValue || 0) +
      (input.investments || 0) +
      (input.businessInventory || 0) +
      (input.receivables || 0)
  );
  const deductibleDebts = Math.max(0, input.debtsDue || 0);
  const netZakatableWealth = Math.max(0, totalAssets - deductibleDebts);
  const nisabThreshold =
    input.standard === 'gold'
      ? GOLD_NISAB_GRAMS * Math.max(0, input.goldPricePerGram || 0)
      : SILVER_NISAB_GRAMS * Math.max(0, input.silverPricePerGram || 0);
  const isEligible = nisabThreshold > 0 && netZakatableWealth >= nisabThreshold;
  const zakatDue = isEligible ? netZakatableWealth * 0.025 : 0;

  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    deductibleDebts: Math.round(deductibleDebts * 100) / 100,
    netZakatableWealth: Math.round(netZakatableWealth * 100) / 100,
    nisabThreshold: Math.round(nisabThreshold * 100) / 100,
    isEligible,
    zakatDue: Math.round(zakatDue * 100) / 100,
  };
}

/**
 * Determine which word index should glow based on audio currentTime & duration.
 * Uses exact Quran.com word segments if available, otherwise syllable-weighted
 * proportional mapping so glow stays smooth and natural across all ayahs.
 */
export function getActiveWordIndex(
  currentTimeSec: number,
  durationSec: number,
  wordTexts: string[],
  segments?: Array<[number, number, number]> // [wordIdx1Based, startMs, endMs]
): number {
  if (!wordTexts.length || currentTimeSec < 0) return -1;

  if (segments && segments.length > 0) {
    const ms = currentTimeSec * 1000;
    for (const [idx1, startMs, endMs] of segments) {
      if (ms >= startMs && ms <= endMs) {
        return Math.max(0, Math.min(wordTexts.length - 1, idx1 - 1));
      }
    }
  }

  if (durationSec <= 0) return 0;
  const progress = Math.max(0, Math.min(0.9999, currentTimeSec / durationSec));
  // Weight words slightly by Arabic character length (longer words take longer to recite)
  const weights = wordTexts.map((w) => Math.max(2, w.length));
  const total = weights.reduce((acc, n) => acc + n, 0);
  const target = progress * total;
  let running = 0;
  for (let i = 0; i < weights.length; i++) {
    running += weights[i];
    if (target <= running) return i;
  }
  return wordTexts.length - 1;
}

/**
 * Lightweight Tajweed class identifier for color-coded recitation mode.
 * Palette uses emerald, teal, cyan, gold, amber, sky — strictly zero red/pink.
 */
export function getWordTajweedClass(word: string): string {
  // Shaddah on Noon or Meem -> Ghunnah
  if (/[نم]\u0651/.test(word) || /[نم]\u064e?\u0651/.test(word)) return 'tj-ghunnah';
  // Maddah sign
  if (/[\u0653\u0670\u06e4]/.test(word)) return 'tj-madd';
  // Qalqalah letters with sukun (ق ط ب ج د)
  if (/[قطبجد]\u0652/.test(word) || /[قطبجد]\u06e1/.test(word)) return 'tj-qalqalah';
  // Tanween / Noon sakin indicators
  if (/[\u064b\u064c\u064d]/.test(word) || /ن\u0652/.test(word)) return 'tj-ikhfa';
  // Allah lam / solar lam
  if (/اللّ|ٱللّ|لِلّ/.test(word)) return 'tj-lam';
  return '';
}

export function getCompassDirection(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(fixAngle(deg) / 45) % 8;
  return dirs[idx];
}
