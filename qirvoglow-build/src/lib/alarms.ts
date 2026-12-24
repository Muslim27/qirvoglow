import type { AlarmItem, AppSettings } from '../types';
import { calculatePrayerTimes, CITY_PRESETS } from './islamicMath';
import { T } from './ui';

export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export const PRAYER_NAMES = { fajr: ['ফজর', 'Fajr'], dhuhr: ['যোহর', 'Dhuhr'], asr: ['আসর', 'Asr'], maghrib: ['মাগরিব', 'Maghrib'], isha: ['এশা', 'Isha'] } as const;
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

/** Saved alarms, with one row per prayer and the old Fajr-alarm setting carried over. */
export function getAlarms(s: AppSettings): AlarmItem[] {
  const saved = s.alarms || [];
  const prayers: AlarmItem[] = PRAYER_KEYS.map((p) => saved.find((a) => a.id === `prayer-${p}`) || {
    id: `prayer-${p}`, type: 'prayer', prayer: p, offset: 0, time: '05:00', days: ALL_DAYS, label: '', challenge: p === 'fajr' ? s.fajrChallenge : 'none', enabled: false,
  });
  const custom = s.alarms
    ? saved.filter((a) => a.type === 'custom')
    : s.fajrAlarmEnabled
      ? [{ id: 'custom-fajr', type: 'custom' as const, offset: 0, time: s.fajrAlarmTime, days: ALL_DAYS, label: '', challenge: s.fajrChallenge, enabled: true }]
      : [];
  return [...prayers, ...custom];
}

export function alarmPlace(s: AppSettings) {
  const city = CITY_PRESETS.find((c) => c.id === s.cityId) || CITY_PRESETS[0];
  const gps = s.customLat !== null && s.customLat !== undefined;
  return { lat: s.customLat ?? city.lat, lng: s.customLng ?? city.lng, tz: gps ? null : city.timezoneOffset };
}

/** Next ring time of an alarm (mirrors the native scheduler), or null. */
export function nextRing(a: AlarmItem, s: AppSettings, now: Date): Date | null {
  const place = alarmPlace(s);
  for (let d = -1; d <= 8; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
    if (a.days.length && !a.days.includes(day.getDay())) continue;
    let at: Date;
    if (a.type === 'prayer') {
      const tz = place.tz ?? -day.getTimezoneOffset() / 60;
      const hours = calculatePrayerTimes(day, place.lat, place.lng, tz, s.calcMethod, s.asrSchool)[a.prayer!];
      at = new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) + (Math.round((hours - tz) * 60) + a.offset) * 60000);
    } else {
      const [h, m] = a.time.split(':').map(Number);
      at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
    }
    if (at.getTime() > now.getTime()) return at;
  }
  return null;
}

export function alarmName(a: AlarmItem, bn: boolean): string {
  if (a.type === 'prayer') return PRAYER_NAMES[a.prayer!][bn ? 0 : 1] && (bn ? PRAYER_NAMES[a.prayer!][0] : T(PRAYER_NAMES[a.prayer!][1]));
  return a.label.trim() || (bn ? 'অ্যালার্ম' : T('Alarm'));
}

/** Hand the alarms (with translated ring-screen texts) to the Android scheduler. */
export function syncAlarms(s: AppSettings) {
  const bridge = (window as any).QirvoBridge;
  if (!bridge?.setAlarms) return;
  const bn = s.language === 'bn';
  const place = alarmPlace(s);
  bridge.setAlarms(JSON.stringify({
    ...place,
    method: s.calcMethod,
    hanafi: s.asrSchool === 'hanafi',
    text: {
      alarm: bn ? 'অ্যালার্ম' : T('Alarm'),
      wake: bn ? 'উঠে পড়ুন — সময় হয়েছে' : T('Wake up — it is time'),
      dismiss: bn ? 'অ্যালার্ম বন্ধ করুন' : T('Dismiss'),
      snooze: bn ? '৫ মিনিট পরে' : T('Snooze 5 min'),
      phrase: bn ? 'লিখুন: Alhamdulillah' : T('Type: Alhamdulillah'),
      shake: bn ? 'ঝাঁকান বা চাপুন' : T('Shake or tap'),
      wrong: bn ? 'আবার চেষ্টা করুন' : T('Try again'),
    },
    alarms: getAlarms(s).map((a) => ({ ...a, label: alarmName(a, bn) })),
  }));
}
