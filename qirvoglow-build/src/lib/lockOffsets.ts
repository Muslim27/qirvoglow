import { CITY_PRESETS } from './islamicMath';

export const LOCK_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

// Jamaat-offset defaults by country (minutes after waqt start).
// Bangladesh jamaat (Islamic Foundation, Dhaka 2026-12-20): Fajr 6:00 (waqt 5:15),
// Dhuhr 1:15 (11:57), Asr 4:00 (3:40), Maghrib 5:26 (5:16), Isha 7:30 (6:37).
// Auto lock starts ~5 min BEFORE jamaat. Base offsets below are today's values;
// seasonalBdOffsets() recomputes them from each day's waqt so the lock stays
// before jamaat as seasons shift waqt/jamaat clock times.
export const LOCK_DEFAULTS_BD: Record<string, number> = { fajr: 40, dhuhr: 73, asr: 15, maghrib: 5, isha: 48 };
export const LOCK_OLD_DEFAULTS_BD: Record<string, number> = { fajr: 30, dhuhr: 75, asr: 30, maghrib: 10, isha: 45 };
export const LOCK_DEFAULTS_PK_IN: Record<string, number> = { fajr: 30, dhuhr: 75, asr: 30, maghrib: 10, isha: 45 };
export const LOCK_DEFAULTS_OTHER: Record<string, number> = { fajr: 20, dhuhr: 30, asr: 20, maghrib: 10, isha: 30 };

export function detectCountryCode(s: any): string {
  const cc = `${s?.countryCode || ''}`.toUpperCase();
  if (cc) return cc;
  const name = `${s?.customCityName || ''}`.toLowerCase();
  if (name.includes('bangladesh') || name.includes('dhaka')) return 'BD';
  if (name.includes('pakistan') || name.includes('karachi')) return 'PK';
  if (name.includes('india') || name.includes('delhi')) return 'IN';
  if (name.includes('afghanistan') || name.includes('kabul')) return 'AF';
  const lat = s?.customLat, lng = s?.customLng;
  if (lat != null && lng != null) {
    if (lat >= 20.5 && lat <= 26.7 && lng >= 88 && lng <= 92.7) return 'BD';
    if (lat >= 23 && lat <= 37.5 && lng >= 60.5 && lng <= 77.5) return 'PK';
    if (lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 97.5) return 'IN';
  }
  const city = CITY_PRESETS.find((c) => c.id === s?.cityId);
  if (city) {
    if (city.country === 'Bangladesh') return 'BD';
    if (city.country === 'Pakistan') return 'PK';
    if (city.country === 'India') return 'IN';
    return city.country;
  }
  return 'BD'; // app default city is Dhaka
}

export function lockDefaultsFor(s: any): Record<string, number> {
  const cc = detectCountryCode(s);
  if (cc === 'BD') return { ...LOCK_DEFAULTS_BD };
  if (cc === 'PK' || cc === 'IN' || cc === 'AF') return { ...LOCK_DEFAULTS_PK_IN };
  return { ...LOCK_DEFAULTS_OTHER };
}

export function effectiveLockOffsets(s: any, override?: Record<string, number>): Record<string, number> {
  return { ...lockDefaultsFor(s), ...(s?.prayerLockOffsets || {}), ...(override || {}) };
}

// Season-aware BD jamaat estimate -> lock offset (minutes after waqt, lock = jamaat-5).
// timesHours: [fajr, dhuhr, asr, maghrib, isha] decimal hours for today.
// Season-aware BD jamaat clock minutes [fajr,dhuhr,asr,maghrib,isha].
export function seasonalBdJamaatMinutes(timesHours: number[]): number[] {
  const m = timesHours.map((h) => Math.round(h * 60));
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const fajrJ = clamp(m[0] + 45, 285, 360);
  const dhuhrJ = 13 * 60 + 15;
  const asrJ = Math.ceil((m[2] + 20) / 15) * 15;
  const maghribJ = m[3] + 10;
  const ishaJ = clamp(m[4] + 53, 19 * 60 + 30, 20 * 60 + 30);
  return [fajrJ, dhuhrJ, asrJ, maghribJ, ishaJ];
}

export function seasonalBdOffsets(timesHours: number[]): Record<string, number> {
  const m = timesHours.map((h) => Math.round(h * 60));
  const jamaat = seasonalBdJamaatMinutes(timesHours);
  const out: Record<string, number> = {};
  LOCK_KEYS.forEach((k, i) => { out[k] = Math.max(0, jamaat[i] - 5 - m[i]); });
  return out;
}

export function lockAutoOffsets(s: any): boolean {
  return detectCountryCode(s) === 'BD' && isAutoDefaults(s?.prayerLockOffsets || {});
}

function isAutoDefaults(offs: Record<string, number>): boolean {
  const eq = (d: Record<string, number>) => LOCK_KEYS.every((k) => (offs[k] ?? d[k]) === d[k]);
  return eq(LOCK_DEFAULTS_BD) || eq(LOCK_OLD_DEFAULTS_BD) || LOCK_KEYS.every((k) => !offs[k]);
}

// Custom mosque jamaat times: settings.customJamaat = { fajr: '06:00', ... }
// fixed clock times set by the user for his own mosque. Missing/invalid =
// auto estimate. Lock + auto-silence start 5 min before the custom jamaat.
export function jamaatModeOf(s: any): 'auto' | 'mine' {
  if (s?.jamaatMode === 'auto' || s?.jamaatMode === 'mine') return s.jamaatMode;
  // Existing users who already set custom times keep them; new = auto.
  return Object.keys(s?.customJamaat || {}).length ? 'mine' : 'auto';
}
export function rawCustomJamaatMinutes(s: any): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  const cj = s?.customJamaat || {};
  LOCK_KEYS.forEach((k) => {
    const v = cj[k];
    const m = typeof v === 'string' ? v.match(/^(\d{1,2}):(\d{2})$/) : null;
    if (m) {
      const mins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      out[k] = mins >= 0 && mins < 24 * 60 ? mins : null;
    } else out[k] = null;
  });
  return out;
}

// Effective custom jamaat: only in 'mine' mode. In 'auto' mode the saved
// custom times are preserved but ignored, so travelling users get jamaat
// auto-estimated for their current area (GPS waqt + country pattern).
export function customJamaatMinutes(s: any): Record<string, number | null> {
  if (jamaatModeOf(s) !== 'mine') { const o: Record<string, number | null> = {}; LOCK_KEYS.forEach((k) => { o[k] = null; }); return o; }
  return rawCustomJamaatMinutes(s);
}

// CSV for the native bridge: minutes-of-day per prayer, -1 = auto.
export function customJamaatCsv(s: any): string {
  const cj = customJamaatMinutes(s);
  return LOCK_KEYS.map((k) => (cj[k] == null ? -1 : cj[k])).join(',');
}

export function lockOffsetsCsvFor(s: any, override?: Record<string, number>, timesHours?: number[]): string {
  let merged = effectiveLockOffsets(s, override);
  // BD + untouched auto defaults + today's times -> season-aware jamaat offsets.
  // A user's own chip choices (override or custom saved values) are respected.
  if (!override && timesHours && timesHours.length === 5 && detectCountryCode(s) === 'BD' && isAutoDefaults(s?.prayerLockOffsets || {})) {
    merged = seasonalBdOffsets(timesHours);
  }
  // Custom mosque jamaat wins over auto/seasonal for that prayer:
  // lock offset = (custom jamaat - 5 min) - today's waqt.
  if (timesHours && timesHours.length === 5) {
    const cj = customJamaatMinutes(s);
    LOCK_KEYS.forEach((k, i) => {
      if (cj[k] != null) merged[k] = (cj[k] as number) - 5 - Math.round(timesHours[i] * 60);
    });
  }
  return LOCK_KEYS.map((k) => merged[k]).join(',');
}

// Jamaat clock time (decimal hours) per prayer, by detected country/location.
// BD: season-aware mosque pattern. PK/IN/AF and others: typical mosque
// pattern after waqt (lock defaults + 5 min). Recomputed daily from waqt,
// so it shifts automatically with season and location.
export function jamaatHoursFor(s: any, timesHours: number[]): Record<string, number> {
  const cc = detectCountryCode(s);
  const out: Record<string, number> = {};
  if (cc === 'BD') {
    const jm = seasonalBdJamaatMinutes(timesHours);
    LOCK_KEYS.forEach((k, i) => { out[k] = jm[i] / 60; });
  } else {
    const base = (cc === 'PK' || cc === 'IN' || cc === 'AF') ? LOCK_DEFAULTS_PK_IN : LOCK_DEFAULTS_OTHER;
    LOCK_KEYS.forEach((k, i) => { out[k] = timesHours[i] + (base[k] + 5) / 60; });
  }
  // User's own mosque jamaat overrides the estimate everywhere it is shown.
  const cj = customJamaatMinutes(s);
  LOCK_KEYS.forEach((k) => { if (cj[k] != null) out[k] = (cj[k] as number) / 60; });
  return out;
}
