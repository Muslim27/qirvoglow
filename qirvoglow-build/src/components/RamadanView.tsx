import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { T } from '../lib/ui';
import type { AppSettings, UserProgress } from '../types';
import { CITY_PRESETS, HIJRI_MONTHS_BN, bnDigits, calculatePrayerTimes, formatPrayerHour, gregorianToHijri } from '../lib/islamicMath';
import { getRamadan } from '../lib/ramadan';
import { triggerHaptic } from '../lib/sound';
import { RamadanIcon } from './FeatureIcons';

interface Props {
  settings: AppSettings;
  progress: UserProgress;
  onToggleFastedDay: (dateKey: string) => void;
}

export function RamadanView({ settings, progress, onToggleFastedDay }: Props) {
  const bn = settings.language === 'bn';
  const num = (v: number | string) => (bn ? bnDigits(v) : String(v));
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sehri and Iftar follow the phone's own place (chosen city if location is off).
  const city = CITY_PRESETS.find((c) => c.id === settings.cityId) || CITY_PRESETS[0];
  const own = settings.customLat !== null && settings.customLat !== undefined;
  const lat = settings.customLat ?? city.lat;
  const lng = settings.customLng ?? city.lng;
  const place = (own && settings.customCityName) || `${city.name}, ${city.country}`;
  const timesOn = (d: Date) => calculatePrayerTimes(d, lat, lng, own ? -d.getTimezoneOffset() / 60 : city.timezoneOffset, settings.calcMethod, settings.asrSchool);
  const clock = (h: number) => formatPrayerHour(h, settings.use24Hour, settings.language);

  const day = now.toDateString();
  const hijri = gregorianToHijri(now, settings.hijriAdjustment);
  const ramadan = useMemo(() => getRamadan(now, settings.hijriAdjustment), [day, settings.hijriAdjustment]);
  const rows = useMemo(
    () => ramadan.days.map((d) => ({ date: d, t: timesOn(d) })),
    [ramadan, lat, lng, own, settings.calcMethod, settings.asrSchool]
  );

  const today = timesOn(now);
  const nowH = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const next = nowH < today.sehriEnd ? 'sehri' : nowH < today.maghrib ? 'iftar' : 'sehri';
  const target = nowH < today.sehriEnd ? today.sehriEnd : nowH < today.maghrib ? today.maghrib : timesOn(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)).sehriEnd + 24;
  const left = Math.max(0, Math.round((target - nowH) * 3600));
  const two = (v: number) => num(String(v).padStart(2, '0'));

  const keyOf = (i: number) => `ramadan-${ramadan.year}-${i + 1}`;
  const fasted = rows.filter((_, i) => progress.fastedDays.includes(keyOf(i))).length;
  const locale = bn ? 'bn-BD' : settings.language;

  return (
    <div className="qg-enter qgr max-w-3xl mx-auto space-y-4">
      <div className="qgr-hero">
        <span className="qgr-stars" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 41 + 6) % 94}%`, top: `${(i * 29 + 4) % 88}%`, animationDelay: `${(i % 7) * 0.4}s` }} />)}</span>
        <RamadanIcon size={74} />
        <div className="qgr-ayah" lang="ar" dir="rtl">شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ</div>
        <div className="qgr-count">
          {ramadan.todayIndex >= 0 ? (
            <><b>{num(ramadan.todayIndex + 1)}</b><span>{bn ? 'তম রমজান চলছে' : T('day of Ramadan')}</span></>
          ) : (
            <><small>{bn ? 'রমজান আসতে আর' : T('Ramadan begins in')}</small><b>{num(ramadan.daysUntil)}</b><span>{bn ? 'দিন' : T('days')}</span></>
          )}
        </div>
        <div className="qgr-date">
          {bn ? `${num(hijri.day)} ${HIJRI_MONTHS_BN[hijri.month - 1]} ${num(hijri.year)} হিজরি` : T('{0} {1} {2} AH', hijri.day, T(hijri.monthName), hijri.year)}
          <br />
          {now.toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="qgr-times">
        <div className={`qgr-time${next === 'sehri' ? ' is-next' : ''}`}>
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M15 3a9 9 0 1 0 6 14A7.500 7.500 0 0 1 15 3Z" fill="#8fa6ff" /><circle cx="19" cy="6" r="1.400" fill="#ffd97a" /></svg>
          <span>{bn ? 'সেহরির শেষ' : T('Sehri ends')}</span>
          <strong>{clock(today.sehriEnd)}</strong>
        </div>
        <div className={`qgr-time${next === 'iftar' ? ' is-next' : ''}`}>
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 17a7 7 0 0 1 14 0Z" fill="#ffb24a" /><path d="M2 19.500h20M12 3v4M4 8l2.500 2.500M20 8l-2.500 2.500" stroke="#f08a2a" strokeWidth="1.800" strokeLinecap="round" /></svg>
          <span>{bn ? 'ইফতার' : T('Iftar')}</span>
          <strong>{clock(today.maghrib)}</strong>
        </div>
      </div>

      <div className="qgr-left">
        <span>{next === 'iftar' ? (bn ? 'ইফতারের বাকি' : T('Time until Iftar')) : (bn ? 'সেহরি শেষ হতে বাকি' : T('Time until Sehri ends'))}</span>
        <b dir="ltr">{two(Math.floor(left / 3600))}:{two(Math.floor((left % 3600) / 60))}:{two(left % 60)}</b>
        <em>📍 {place}</em>
      </div>

      <div className="qgr-cal">
        <h2>{bn ? `রমজান ক্যালেন্ডার ${num(ramadan.year)}` : T('Ramadan Calendar {0}', ramadan.year)}</h2>
        <div className="qgr-progress">
          <span>{bn ? `রোজা রেখেছেন ${num(fasted)} / ${num(rows.length)}` : T('Fasted {0} / {1}', fasted, rows.length)}</span>
          <i><em style={{ width: `${rows.length ? (fasted / rows.length) * 100 : 0}%` }} /></i>
          <small>{bn ? 'রোজা রাখলে ডান পাশের গোল ঘরে টিপ দিন' : T('Tap the circle on the right when you have fasted')}</small>
        </div>
        <div className="qgr-row qgr-head">
          <span>{bn ? 'রোজা' : T('Day')}</span><span>{bn ? 'সেহরি শেষ' : T('Sehri ends')}</span><span>{bn ? 'ইফতার' : T('Iftar')}</span><span aria-hidden="true">✓</span>
        </div>
        {rows.map((r, i) => {
          const done = progress.fastedDays.includes(keyOf(i));
          return (
            <div key={i} className={`qgr-row${i === ramadan.todayIndex ? ' is-today' : ''}${i % 10 === 0 ? ' is-new' : ''}`}>
              <span className="qgr-day"><b>{num(i + 1)}</b><small>{r.date.toLocaleDateString(locale, { day: 'numeric', month: 'short', weekday: 'short' })}</small></span>
              <span dir="ltr">{clock(r.t.sehriEnd)}</span>
              <span dir="ltr">{clock(r.t.maghrib)}</span>
              <button type="button" aria-pressed={done} aria-label={bn ? `${num(i + 1)} নম্বর রোজা` : T('Fast {0}', i + 1)} className={done ? 'is-done' : ''}
                onClick={() => { triggerHaptic(12); onToggleFastedDay(keyOf(i)); }}>
                {done ? <Check className="w-4 h-4" /> : null}
              </button>
            </div>
          );
        })}
        <div className="qgr-note">{bn ? 'চাঁদ দেখার ওপর রমজান শুরুর তারিখ ১–২ দিন আগে-পরে হতে পারে। স্থানীয় ঘোষণা অনুসরণ করুন।' : T('The start of Ramadan depends on the moon sighting and may differ by a day or two. Follow your local announcement.')}</div>
      </div>
    </div>
  );
}
