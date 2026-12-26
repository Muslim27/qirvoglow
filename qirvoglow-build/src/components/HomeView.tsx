import React, { useEffect, useMemo, useState } from 'react';
import { ALL_DUA_COUNT } from './AllDuas';
import { T } from '../lib/ui';
import { getAlarms, nextRing } from '../lib/alarms';
import { ArrowRight, BookOpen, Flame, Gem, Moon, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { DAILY_AYAHS } from '../data/offlineQuran';
import { cleanAyahText } from '../lib/quranApi';
import { translitInScript } from '../lib/translitScript';
import { surahDisplayName } from '../data/surahs';
import { NAMES_OF_ALLAH } from '../data/namesOfAllah';
import {
  CITY_PRESETS,
  HIJRI_MONTHS_BN,
  bnDigits,
  calculatePrayerTimes,
  formatPrayerHour,
  getNextPrayer,
  gregorianToBengali,
  gregorianToHijri,
} from '../lib/islamicMath';
import type {
  AppSettings,
  AppTab,
  LastRead,
  LibrarySubView,
  UserProgress,
  WorshipSubView,
} from '../types';
import {
  QGIconAlarm,
  QGIconBeads,
  QGIconCompass,
  QGIconCrescent,
  QGIconHands,
  QGIconMosque,
  QGIconScroll,
  QGIconStar8,
} from './Icons';

interface HomeViewProps {
  settings: AppSettings;
  strings: TranslationStrings;
  lastRead: LastRead | null;
  progress: UserProgress;
  onNavigateTab: (tab: AppTab) => void;
  onOpenSurah: (surah: number, ayah?: number) => void;
  onOpenWorship: (view: WorshipSubView) => void;
  onOpenLibrary: (view: LibrarySubView) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  settings,
  strings,
  lastRead,
  progress,
  onNavigateTab,
  onOpenSurah,
  onOpenWorship,
  onOpenLibrary,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let lastScrollAt = 0;
    const onScroll = () => { lastScrollAt = Date.now(); };
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('touchmove', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });
    const id = window.setInterval(() => { if (!document.hidden && document.querySelector('.qg-home')?.closest('[data-qg-active]')?.getAttribute('data-qg-active') === '1' && Date.now() - lastScrollAt > 1400) setNow(new Date()); }, 1000);
    return () => { window.clearInterval(id); document.removeEventListener('scroll', onScroll, true); window.removeEventListener('touchmove', onScroll); window.removeEventListener('wheel', onScroll); };
  }, []);

  const activeCity = CITY_PRESETS.find((c) => c.id === settings.cityId) || CITY_PRESETS[0];
  const lat = settings.customLat ?? activeCity.lat;
  const lng = settings.customLng ?? activeCity.lng;
  const tzOffset = settings.customLat !== null ? -new Date().getTimezoneOffset() / 60 : activeCity.timezoneOffset;

  const prayerTimes = useMemo(
    () => calculatePrayerTimes(now, lat, lng, tzOffset, settings.calcMethod, settings.asrSchool),
    [now.toDateString(), lat, lng, tzOffset, settings.calcMethod, settings.asrSchool]
  );
  const nowDecimal = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const nextPrayer = getNextPrayer(prayerTimes, nowDecimal);
  const hijri = gregorianToHijri(now, settings.hijriAdjustment);

  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const dailyAyah = DAILY_AYAHS[dayOfYear % DAILY_AYAHS.length];
  const dailyName = NAMES_OF_ALLAH[dayOfYear % NAMES_OF_ALLAH.length];

  const tiles = [
    {
      label: strings.prayerTimes,
      sub: formatPrayerHour(nextPrayer.timeHours, settings.use24Hour, settings.language),
      icon: QGIconMosque,
      img: '/icons/prayer.png',
      action: () => onOpenWorship('prayer'),
    },
    {
      label: settings.language === 'bn' ? 'অ্যালার্ম' : T("Alarm"),
      sub: (() => { const next = getAlarms(settings).filter((a) => a.enabled).map((a) => nextRing(a, settings, new Date())).filter((d): d is Date => !!d).sort((a, b) => a.getTime() - b.getTime())[0]; return next ? next.toLocaleTimeString(settings.language === 'bn' ? 'bn-BD' : settings.language, { hour: 'numeric', minute: '2-digit' }) : settings.language === 'bn' ? 'বন্ধ' : T("Off"); })(),
      icon: QGIconAlarm,
      img: '/icons/fajr.png',
      action: () => onOpenWorship('fajr'),
    },
    {
      label: settings.language === 'bn' ? 'নামাজ লক' : T("Prayer Lock"),
      sub: settings.language === 'bn' ? 'অ্যাপ লক ও ফোকাস' : T("App lock & focus"),
      icon: QGIconMosque,
      img: '/icons/lock.png',
      action: () => onOpenWorship('lock' as any),
    },
    {
      label: strings.qibla,
      sub: settings.language === 'bn' ? 'কম্পাস ও মানচিত্র' : T("Compass & Map"),
      icon: QGIconCompass,
      img: '/icons/qibla.png',
      action: () => onOpenWorship('qibla'),
    },
    {
      label: strings.dhikrCounter,
      sub: settings.language === 'bn' ? 'তসবিহ রিং' : T("Bead ring"),
      icon: QGIconBeads,
      img: '/icons/dhikr.png',
      action: () => onOpenWorship('dhikr'),
    },
    {
      label: strings.morningEveningAdhkar,
      sub: settings.language === 'bn' ? 'নববী দৈনিক যিকির' : T("Prophetic daily"),
      icon: QGIconHands,
      img: '/icons/adhkar.png',
      action: () => onOpenLibrary('adhkar'),
    },
    {
      label: strings.hisnulMuslim,
      sub: settings.language === 'bn' ? `${String(ALL_DUA_COUNT).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])}টি দোয়া` : T("{0} duas", ALL_DUA_COUNT),
      icon: QGIconCrescent,
      img: '/icons/hisnul.png',
      action: () => onOpenLibrary('hisnul'),
    },
    {
      label: strings.namesOfAllah,
      sub: settings.language === 'bn' ? 'অডিও ও কুইজ' : T("Audio & Quiz"),
      icon: QGIconStar8,
      img: '/icons/names99.png',
      action: () => onOpenWorship('names'),
    },
    {
      label: strings.hadith,
      sub: settings.language === 'bn' ? 'সহীহ সংকলন' : T("Sahih collections"),
      icon: QGIconScroll,
      img: '/icons/hadith.png',
      action: () => onOpenLibrary('hadith'),
    },
  ];

  return (
    <div className="qg-home qg-enter space-y-8 pb-20">
      {/* PRIMARY HERO: Next Prayer Countdown + Continue Reading */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className="lg:col-span-7 rounded-3xl p-6 sm:p-8 border qg-mushaf-surface qg-next-card flex flex-col justify-between relative overflow-hidden"
          style={{ borderColor: 'var(--qg-border-strong)' }}
        >
          {/* Subtle ambient radial light */}
          <div
            className="absolute -top-20 -right-20 w-72 h-72 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(94,242,165,0.12), transparent 68%)' }}
          />
          <div className="qg-next-ornament" aria-hidden="true">❖&nbsp;&nbsp;☾&nbsp;&nbsp;❖</div>
          <div className="relative space-y-1.5">
            {(() => {
              const bn = settings.language === 'bn';
              const loc = bn ? 'bn-BD' : settings.language;
              const beng = gregorianToBengali(now);
              const place = settings.customCityName || (bn ? activeCity.bnLabel || T(activeCity.name) : T(activeCity.name));
              const rows: [string, string, string][] = [];
              if (bn) rows.push(['bn', 'বাংলা', `${bnDigits(beng.day)} ${beng.monthNameBn} ${bnDigits(beng.year)} বঙ্গাব্দ`]);
              rows.push(['ar', bn ? 'আরবি' : T('Hijri'), bn
                ? `${bnDigits(hijri.day)} ${HIJRI_MONTHS_BN[hijri.month - 1]} ${bnDigits(hijri.year)} হিজরি`
                : `${hijri.day} ${T(hijri.monthName)} ${hijri.year}`]);
              rows.push(['en', bn ? 'ইংরেজি' : T('Gregorian'), new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).format(now)]);
              return (
                <div className="qg-dates">
                  <div className="qg-dates-head">
                    <span className="qg-dates-day">{new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(now)}</span>
                    <span className="qg-dates-place">{place}</span>
                  </div>
                  {rows.map(([key, label, value]) => (
                    <div key={key} className={`qg-dates-row qg-dates-${key}`}>
                      <span className="qg-dates-label">{label}</span>
                      <span className="qg-dates-value">{value}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
            <div className="flex flex-wrap items-center gap-3 pt-1.5 pb-0.5" aria-live="off">
              <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border whitespace-nowrap"
                style={{ borderColor: 'var(--qg-border-strong)', background: 'linear-gradient(135deg, rgba(94,242,165,0.14), rgba(216,178,104,0.14))', boxShadow: '0 0 16px rgba(94,242,165,0.18)' }}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: '#5ef2a5', boxShadow: '0 0 10px #5ef2a5', animation: 'qgPulseSoft 1.6s ease-in-out infinite' }} />
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--qg-text-muted)' }}>
                  {{ en:'', bn:'এখন সময়', ru:'Текущее время', es:'Hora actual', ur:'موجودہ وقت', hi:'वर्तमान समय', id:'Waktu sekarang', tr:'Şu anki saat', fr:'Heure actuelle', ms:'Masa sekarang', ar:'الوقت الحالي' }[settings.language] || 'Current time'}
                </span>
                <span className="qg-time-font text-lg whitespace-nowrap" style={{ color: 'var(--qg-glow)', textShadow: '0 0 14px rgba(94,242,165,0.45)' }}>
                  {(() => { const h12 = now.getHours() % 12 || 12; const mm = String(now.getMinutes()).padStart(2, '0'); const ss = String(now.getSeconds()).padStart(2, '0'); return `${h12}:${mm}:${ss} ${now.getHours() >= 12 ? 'PM' : 'AM'}`; })()}
                </span>
              </span>
              <span className="text-[11px]" style={{ color: 'var(--qg-text-subtle)' }}>
                {new Intl.DateTimeFormat(settings.language, { timeZoneName: 'long' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance" style={{ color: 'var(--qg-text)' }}>
              {strings.nextPrayer}:{' '}
              <span className="capitalize" style={{ color: 'var(--qg-gold-bright)' }}>
                {strings[nextPrayer.name]}
              </span>
            </h1>
            <p className="text-sm" style={{ color: 'var(--qg-text-muted)' }}>
              {strings.appTagline}
            </p>
          </div>

          <div className="relative mt-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs block mb-1" style={{ color: 'var(--qg-text-subtle)' }}>
                {{ en:'', bn:'ওয়াক্ত শুরু', ru:'Вакт начинается в', es:'El waqt comienza a las', ur:'وقت شروع', hi:'वक़्त शुरू', id:'Waqt mulai', tr:'Vakit başlangıcı', fr:'Le waqt commence à', ms:'Waqt bermula', ar:'يبدأ الوقت' }[settings.language] || 'Waqt begins at'} {formatPrayerHour(nextPrayer.timeHours, settings.use24Hour, settings.language)}
              </span>
              <div
                className="qg-time-font text-5xl sm:text-6xl"
                style={{ color: 'var(--qg-glow)', textShadow: '0 0 24px rgba(94,242,165,0.28)' }}
              >
                {nextPrayer.formattedCountdown}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('quran')}
              className="qg-3d-btn qg-3d-gold min-h-[52px] px-7 text-sm font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--qg-gold)',
                color: '#041410',
                boxShadow: '0 8px 24px rgba(216,178,104,0.2)',
              }}
            >
              <BookOpen className="w-4 h-4" />
              {strings.openReader}
            </button>
          </div>

          <div className="relative mt-6 grid grid-cols-5 gap-2 text-center qg-home-chips">
            {([
              { n: 'fajr', Icon: Sunrise },
              { n: 'dhuhr', Icon: Sun },
              { n: 'asr', Icon: Sunset },
              { n: 'maghrib', Icon: Moon },
              { n: 'isha', Icon: MoonStar },
            ] as const).map(({ n, Icon }) => {
              const isNext = nextPrayer.name === n;
              const passed = !isNext && prayerTimes[n] < nowDecimal;
              return (
                <div key={n} className={`qg-home-chip${isNext ? ' qg-home-chip-next' : ''}${passed ? ' qg-home-chip-passed' : ''}`}>
                  {isNext && <span className="qg-home-chip-badge" aria-hidden="true">◆</span>}
                  <span className="qg-home-chip-icon" aria-hidden="true"><Icon className="w-4 h-4" /></span>
                  <div className="qg-home-chip-name">{strings[n]}</div>
                  <div className="qg-home-chip-time font-mono-num">{formatPrayerHour(prayerTimes[n], settings.use24Hour, settings.language)}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Continue Reading Companion Card */}
        <button
          type="button"
          onClick={() => onOpenSurah(lastRead?.surah || 1, lastRead?.ayah || 1)}
          className="lg:col-span-5 rounded-3xl p-6 sm:p-7 border text-left flex flex-col justify-between transition-colors hover:border-[#d8b268]/50 cursor-pointer group"
          style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium" style={{ color: 'var(--qg-glow)' }}>
              {strings.continueReading}
            </span>
            <ArrowRight
              className="w-4 h-4 transition-transform group-hover:translate-x-1"
              style={{ color: 'var(--qg-gold)' }}
            />
          </div>

          <div className="my-6">
            <div className="font-quran-uthmani text-4xl sm:text-5xl leading-tight" style={{ color: 'var(--qg-gold-bright)' }}>
              {lastRead?.surahArabic || 'الفاتحة'}
            </div>
            <h2 className="mt-2 text-xl font-semibold" style={{ color: 'var(--qg-text)' }}>
              {settings.language === 'bn' ? bnDigits(lastRead?.surah || 1) : lastRead?.surah || 1}. {surahDisplayName(lastRead?.surah || 1, settings.language)}
            </h2>
            <p className="text-xs font-mono-num mt-1" style={{ color: 'var(--qg-text-muted)' }}>
              {settings.language === 'bn' ? `আয়াত ${bnDigits(lastRead?.ayah || 1)} · পৃষ্ঠা ${bnDigits(lastRead?.page || 1)}` : T("Ayah {0} · Page {1}", lastRead?.ayah || 1, lastRead?.page || 1)}
            </p>
          </div>

          {/* Subtle mini progress indicator strip */}
          <div className="flex items-center justify-between pt-4 border-t text-xs font-mono-num" style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text-muted)' }}>
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" style={{ color: 'var(--qg-gold)' }} />
              {settings.language === 'bn' ? bnDigits(progress.readingStreak) : progress.readingStreak} {progress.readingStreak === 1 && settings.language === 'en' ? 'day' : strings.days}
            </span>
            <span className="flex items-center gap-1.5">
              <Gem className="w-3.5 h-3.5" style={{ color: 'var(--qg-glow)' }} />
              {settings.language === 'bn' ? bnDigits(progress.gems) : progress.gems}
            </span>
          </div>
        </button>
      </section>

      {/* Quiet Widget Strip: Daily Ayah + Name of the Day */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <button
          type="button"
          onClick={() => onOpenSurah(dailyAyah.surah, dailyAyah.ayah)}
          className="lg:col-span-8 rounded-3xl p-6 border text-left space-y-3 transition-colors hover:border-[#d8b268]/40 cursor-pointer"
          style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
        >
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: 'var(--qg-gold)' }}>{strings.dailyAyah}</span>
            <span className="font-mono-num" style={{ color: 'var(--qg-text-subtle)' }}>{dailyAyah.ref}</span>
          </div>
          <p className="font-quran-uthmani text-2xl sm:text-3xl leading-[1.9] text-right" dir="rtl" style={{ color: 'var(--qg-text)' }}>
            {cleanAyahText(dailyAyah.arabic)}
          </p>
          <p className={`text-sm ${settings.language === 'bn' ? 'font-bengali' : ''}`} style={{ color: 'var(--qg-text-muted)' }}>
            “{settings.language === 'bn' ? dailyAyah.bn : dailyAyah.en}”
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenWorship('names')}
          className="lg:col-span-4 rounded-3xl p-6 border text-left flex flex-col justify-between transition-colors hover:border-[#5ef2a5]/35 cursor-pointer"
          style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
        >
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: 'var(--qg-glow)' }}>{strings.nameOfTheDay}</span>
            <span className="font-mono-num" style={{ color: 'var(--qg-text-subtle)' }}>#{dailyName.number}</span>
          </div>
          <div className="my-4">
            <div className="font-quran-uthmani text-4xl" style={{ color: 'var(--qg-gold-bright)' }}>
              {cleanAyahText(dailyName.arabic)}
            </div>
            <div className="mt-1 font-semibold text-base" style={{ color: 'var(--qg-text)' }}>
              {translitInScript(dailyName.transliteration, settings.language)}
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--qg-text-muted)' }}>
              {settings.language === 'bn' ? dailyName.meaningBn : dailyName.meaningEn}
            </div>
          </div>
        </button>
      </section>

      {/* Calm Feature Tiles with Custom Geometric Icons */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold" style={{ color: 'var(--qg-text)' }}>
            {strings.quickFeatures}
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => onOpenLibrary('calendar')}
              className="hover:underline underline-offset-4 cursor-pointer"
              style={{ color: 'var(--qg-gold)' }}
            >
              {strings.ramadanMode}
            </button>
            <button
              type="button"
              onClick={() => onOpenLibrary('zakat')}
              className="hover:underline underline-offset-4 cursor-pointer"
              style={{ color: 'var(--qg-gold)' }}
            >
              {strings.zakatCalculator}
            </button>
          </div>
        </div>

        <div className="qg-worship-grid grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.action}
                className="qg-cv-tile qg-worship-tile rounded-2xl p-4 sm:p-5 border text-left space-y-3 cursor-pointer group"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
              >
                <img
                  src={(tile as any).img}
                  alt=""
                  width={48}
                  height={48}
                  className="qg-worship-icon w-12 h-12 rounded-2xl object-contain"
                  style={{ filter: 'drop-shadow(0 4px 10px rgba(4,60,40,0.25))' }}
                  loading="lazy"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                />
                <div>
                  <div className="text-sm font-semibold truncate" style={{ color: 'var(--qg-text)' }}>
                    {tile.label}
                  </div>
                  <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--qg-text-muted)' }}>
                    {tile.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
