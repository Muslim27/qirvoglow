import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePrayerTimes,
  getNextPrayer,
  calculateQiblaBearing,
  calculateDistanceToKaabaKm,
  getGreatCirclePoints,
  gregorianToHijri,
  calculateZakat,
  getActiveWordIndex,
  formatCountdown,
  formatPrayerHour,
  gregorianToBengali,
  KAABA_LAT,
  KAABA_LNG,
} from './islamicMath';

test('Qibla bearing from London points roughly ESE (~119°)', () => {
  const bearing = calculateQiblaBearing(51.5072, -0.1276);
  assert.ok(bearing > 115 && bearing < 123, `Expected ~119°, got ${bearing}`);
});

test('Qibla bearing from Dhaka points roughly WNW (~277°)', () => {
  const bearing = calculateQiblaBearing(23.8103, 90.4125);
  assert.ok(bearing > 272 && bearing < 282, `Expected ~277°, got ${bearing}`);
});

test('Distance to Kaaba from Kaaba itself is 0 km', () => {
  assert.equal(calculateDistanceToKaabaKm(KAABA_LAT, KAABA_LNG), 0);
});

test('Great circle path starts at origin and ends at Kaaba', () => {
  const pts = getGreatCirclePoints(23.8103, 90.4125, 10);
  assert.equal(pts.length, 11);
  assert.ok(Math.abs(pts[0].lat - 23.8103) < 0.01);
  assert.ok(Math.abs(pts[pts.length - 1].lat - KAABA_LAT) < 0.01);
});

test('Prayer times follow chronological order (Fajr < Sunrise < Dhuhr < Asr < Maghrib < Isha)', () => {
  const times = calculatePrayerTimes(new Date(2026, 2, 15), 23.8103, 90.4125, 6, 'Karachi', 'hanafi');
  assert.ok(times.fajr < times.sunrise, 'Fajr before Sunrise');
  assert.ok(times.sunrise < times.dhuhr, 'Sunrise before Dhuhr');
  assert.ok(times.dhuhr < times.asr, 'Dhuhr before Asr');
  assert.ok(times.asr < times.maghrib, 'Asr before Maghrib');
  assert.ok(times.maghrib < times.isha, 'Maghrib before Isha');
});

test('Hanafi Asr is strictly later than Shafi Asr', () => {
  const d = new Date(2026, 5, 21);
  const shafi = calculatePrayerTimes(d, 23.8103, 90.4125, 6, 'MWL', 'shafi');
  const hanafi = calculatePrayerTimes(d, 23.8103, 90.4125, 6, 'MWL', 'hanafi');
  assert.ok(hanafi.asr > shafi.asr, `Expected Hanafi (${hanafi.asr}) > Shafi (${shafi.asr})`);
});

test('getNextPrayer wraps to tomorrow Fajr after Isha', () => {
  const times = calculatePrayerTimes(new Date(2026, 2, 15), 23.8103, 90.4125, 6, 'MWL', 'shafi');
  const next = getNextPrayer(times, times.isha + 0.5);
  assert.equal(next.name, 'fajr');
  assert.equal(next.isTomorrow, true);
  assert.ok(next.secondsRemaining > 0);
});

test('formatCountdown and formatPrayerHour produce clean tabular output', () => {
  assert.equal(formatCountdown(3665), '01:01:05');
  assert.equal(formatPrayerHour(5.5, false), '5:30 AM');
  assert.equal(formatPrayerHour(18.25, true), '18:15');
});

test('gregorianToHijri returns valid Hijri date structure', () => {
  const hijri = gregorianToHijri(new Date(2026, 2, 1));
  assert.ok(hijri.day >= 1 && hijri.day <= 30);
  assert.ok(hijri.month >= 1 && hijri.month <= 12);
  assert.ok(hijri.year >= 1446 && hijri.year <= 1449);
});

test('calculateZakat calculates 2.5% above Nisab and 0 below Nisab', () => {
  const eligible = calculateZakat({
    cash: 10000,
    bankSavings: 5000,
    goldValue: 0,
    silverValue: 0,
    investments: 0,
    businessInventory: 0,
    receivables: 0,
    debtsDue: 1000,
    goldPricePerGram: 90,
    silverPricePerGram: 1.1,
    standard: 'gold',
  });
  assert.equal(eligible.isEligible, true);
  assert.equal(eligible.netZakatableWealth, 14000);
  assert.equal(eligible.zakatDue, 350);

  const ineligible = calculateZakat({
    cash: 500,
    bankSavings: 0,
    goldValue: 0,
    silverValue: 0,
    investments: 0,
    businessInventory: 0,
    receivables: 0,
    debtsDue: 0,
    goldPricePerGram: 90,
    silverPricePerGram: 1.1,
    standard: 'gold',
  });
  assert.equal(ineligible.isEligible, false);
  assert.equal(ineligible.zakatDue, 0);
});

test('getActiveWordIndex maps audio segments and weighted fallback accurately', () => {
  const words = ['بِسْمِ', 'اللَّهِ', 'الرَّحْمَٰنِ', 'الرَّحِيمِ'];
  const segs: Array<[number, number, number]> = [
    [1, 0, 500],
    [2, 501, 1200],
    [3, 1201, 2000],
    [4, 2001, 3000],
  ];
  assert.equal(getActiveWordIndex(0.8, 3, words, segs), 1);
  assert.equal(getActiveWordIndex(2.5, 3, words, segs), 3);
  assert.equal(getActiveWordIndex(0.1, 4, words), 0);
  assert.equal(getActiveWordIndex(3.9, 4, words), 3);
});

test('Bangladesh Bengali date: 20 Dec 2026 = 5 Poush 1433; 14 Apr 2026 = 1 Boishakh 1433', () => {
  const d = gregorianToBengali(new Date(2026, 11, 20));
  assert.equal(d.day, 5); assert.equal(d.monthNameEn, 'Poush'); assert.equal(d.year, 1433);
  const b = gregorianToBengali(new Date(2026, 3, 14));
  assert.equal(b.day, 1); assert.equal(b.monthNameEn, 'Boishakh'); assert.equal(b.year, 1433);
  const before = gregorianToBengali(new Date(2026, 3, 13));
  assert.equal(before.monthNameEn, 'Choitro'); assert.equal(before.year, 1432);
});

test('Dhaka 20 Dec 2026 Karachi/Hanafi matches Bangladesh schedule within a minute', () => {
  const t = calculatePrayerTimes(new Date(2026, 11, 20), 23.8103, 90.4125, 6, 'Karachi', 'hanafi');
  assert.equal(formatPrayerHour(t.fajr), '5:15 AM');
  assert.equal(formatPrayerHour(t.sunrise), '6:36 AM');
  assert.equal(formatPrayerHour(t.dhuhr), '11:57 AM');
  assert.equal(formatPrayerHour(t.asr), '3:40 PM');
  assert.equal(formatPrayerHour(t.maghrib), '5:16 PM');
  assert.equal(formatPrayerHour(t.isha), '6:37 PM');
  assert.equal(formatPrayerHour(t.fajr, false, 'bn'), '৫:১৫ AM');
});
