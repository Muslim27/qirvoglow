import React, { useEffect, useMemo, useState } from 'react';
import { T, setUiLang } from './lib/ui';
import { syncAlarms } from './lib/alarms';
import { Check, ChevronDown, Globe, Moon, Sun, WifiOff } from 'lucide-react';
import { LANGUAGES, getStrings } from './data/i18n';
import { CITY_PRESETS, calculatePrayerTimes } from './lib/islamicMath';
import { lockDefaultsFor, lockOffsetsCsvFor, lockAutoOffsets, detectCountryCode, customJamaatCsv, LOCK_KEYS } from './lib/lockOffsets';
import { useAppState } from './hooks/useAppState';
import { toggleThemePatch } from './lib/themeToggle';
import { useOnlineStatus } from './hooks/usePWA';
import type { AppTab, LibrarySubView, WorshipSubView } from './types';
import { OpeningSplash } from './components/OpeningSplash';
import { preloadOfflineBundle } from './lib/quranApi';
import { preloadAdhan } from './lib/adhanPlayer';
import { HomeView } from './components/HomeView';
import { QuranHub } from './components/QuranHub';
import { QuranReader } from './components/QuranReader';
import { WorshipView } from './components/WorshipView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import {
  QGIconHome,
  QGIconMosque,
  QGIconQuran,
  QGIconScroll,
  QGIconSliders,
} from './components/Icons';

/* v55 videofix: the page scrolls inside <main id="qg-scroll">, not the
   WebView root. Root scrolling on the low-end phone repainted the fixed
   nav/header over moving tiles -> blank patches + ghost double text. */
function scrollAppTop() {
  document.getElementById('qg-scroll')?.scrollTo(0, 0);
  window.scrollTo(0, 0);
}

export default function App() {
  const state = useAppState();
  const isOnline = useOnlineStatus();
  setUiLang(state.settings.language);
  const strings = useMemo(() => getStrings(state.settings.language), [state.settings.language]);
  // Lock screens follow app language: bn = Bengali+English, others = that language only
  useEffect(() => {
    try { (window as any).QirvoBridge?.setAppLanguage?.(state.settings.language); } catch {}
    // Whole-app RTL for Arabic/Urdu (was never applied)
    try {
      const lang = LANGUAGES.find((l) => l.code === state.settings.language);
      document.documentElement.dir = lang?.dir || 'ltr';
      document.documentElement.lang = state.settings.language;
    } catch {}
  }, [state.settings.language]);

  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const autostart = params?.get('autostart') === '1';
  const openLock = params?.get('open') === 'lock';

  const [showSplash, setShowSplash] = useState(!autostart && !openLock && !(window as any).__qgSkipBoot);
  const [activeTab, setActiveTab] = useState<AppTab>(openLock ? 'worship' : 'home');
  const [readerSurah, setReaderSurah] = useState<number | null>(null);
  const [hubFocusSurah, setHubFocusSurah] = useState<number | null>(null);
  const [readerInitialAyah, setReaderInitialAyah] = useState<number>(1);
  const [worshipView, setWorshipView] = useState<WorshipSubView>(openLock ? 'lock' : 'prayer');
  const [libraryView, setLibraryView] = useState<LibrarySubView>('adhkar');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  // v56 memorize/perf (Sheikh 2026-12-22): keep visited tabs mounted
  // (display:none) so a tap shows the page instantly instead of
  // re-rendering the whole heavy page from zero every time.
  const [visitedTabs, setVisitedTabs] = useState<Record<string, boolean>>({ home: true, [openLock ? 'worship' : 'home']: true });
  useEffect(() => { setVisitedTabs((v) => (v[activeTab] ? v : { ...v, [activeTab]: true })); }, [activeTab]);
  // v56 instant first-load (Sheikh 2026-12-22): mount every tab one by
  // one BEHIND the opening splash (staggered so the animation stays
  // smooth) and decode banner/icon images there, so the first tap on
  // Quran/Worship/Library/Settings and the first surah banner are
  // already rendered+painted — no white flash, no late design, no
  // first-scroll break. Panes stay mounted afterwards (visibility,
  // never unmount), so returning is instant too.
  useEffect(() => {
    if (showSplash) return; // cold opening must stay smooth (Sheikh 2026-12-22)
    const order: AppTab[] = ['quran', 'worship', 'library', 'settings'];
    const timers = order.map((tab, i) => window.setTimeout(
      () => setVisitedTabs((v) => (v[tab] ? v : { ...v, [tab]: true })), 120 + i * 220));
    const imgTimer = window.setTimeout(() => {
      ['/reader-banner.jpg', '/qibla-earth.jpg',
       '/icons/nav-home2.png', '/icons/nav-quran.png', '/icons/nav-worship.png',
       '/icons/nav-library.png', '/icons/nav-settings.png',
       '/icons/prayer.png', '/icons/fajr.png', '/icons/lock.png', '/icons/qibla.png',
       '/icons/dhikr.png', '/icons/adhkar.png', '/icons/hisnul.png',
       '/icons/names99.png', '/icons/hadith.png',
       // Settings page art: decode early so its first scroll is not blank.
       '/icons/aqsa.svg', '/icons/chime.svg', '/icons/hanafi.svg', '/icons/indopak.svg', '/icons/madinah.svg', '/icons/makkah.svg', '/icons/set-appearance.svg', '/icons/set-ayah.svg', '/icons/set-bell.svg', '/icons/set-clear.svg', '/icons/set-database.svg', '/icons/set-export.svg', '/icons/set-hadith.svg', '/icons/set-language.svg', '/icons/set-moon.svg', '/icons/set-phone.svg', '/icons/set-reader.svg', '/icons/set-replay.svg', '/icons/set-restore.svg', '/icons/set-shield.svg', '/icons/set-sun.svg', '/icons/shafi.svg', '/icons/uthmani.svg', '/reciters/abdulbasit.jpg', '/reciters/ajamy.jpg', '/reciters/alafasy.jpg', '/reciters/ghamdi.jpg', '/reciters/husary.jpg', '/reciters/maher.jpg', '/reciters/minshawi.jpg', '/reciters/shatri.jpg', '/reciters/sudais.jpg', '/reciters/yasser.jpg',
      ].forEach((src) => { const im = new Image(); im.src = src; im.decode?.().catch(() => {}); });
    }, 60);
    return () => { timers.forEach(clearTimeout); clearTimeout(imgTimer); };
  }, [showSplash]);
  // Pane class: active = normal flow; inactive during splash = painted
  // warm behind the splash; inactive after = visibility-hidden (kept
  // mounted, layout/images warm, no scroll-height contribution).
  const paneCls = (tab: AppTab) => activeTab === tab && !(tab === 'quran' && readerSurah !== null)
    ? 'qg-tab-pane'
    : `qg-tab-pane ${showSplash ? 'qg-tab-pane-warm' : 'qg-tab-pane-hidden'}`;

  // Warm bundled offline Quran and the Arabic font right at launch (behind
  // the opening screen) so even the very first surah tap is instant.
  useEffect(() => {
    preloadOfflineBundle();
    try { document.fonts?.load('700 30px "Scheherazade New"', '\u0628\u0633\u0645'); } catch {}
    const banner = new Image(); banner.src = '/reader-banner.jpg';
  }, []);

  useEffect(() => {
    if (showSplash) return;
    const t = window.setTimeout(preloadOfflineBundle, 500);
    // Buffer adhan early so the Preview tap starts sound instantly
    const t2 = window.setTimeout(preloadAdhan, 1800);
    return () => { window.clearTimeout(t); window.clearTimeout(t2); };
  }, [showSplash]);

  // City auto by GPS worldwide (Sheikh 2026-12-21): every launch the
  // phone's own location sets city/country/prayer times/Qibla/lock —
  // no manual city set needed, travel updates itself. Manual city
  // dropdown stays only as fallback if permission is denied/offline.
  // Method/school auto-set only when the COUNTRY changes, so a manual
  // method choice inside the same country is respected.
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      const prev: any = state.settings;
      const moved = prev.customLat == null || Math.abs(prev.customLat - la) > 0.05 || Math.abs((prev.customLng ?? 0) - lo) > 0.05;
      if (moved) state.updateSettings({ customLat: la, customLng: lo, customCityName: prev.customCityName || 'GPS' });
      fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${la}&longitude=${lo}&localityLanguage=en`)
        .then((r) => r.json()).then((d) => {
          const cc = (d.countryCode || '').toUpperCase();
          const place = d.city || d.locality ? `${d.city || d.locality}, ${d.countryName || ''}` : (d.countryName || 'GPS');
          const patch: any = { customLat: la, customLng: lo, countryCode: cc, customCityName: place };
          if (cc && cc !== prev.countryCode) {
            const methodByCountry: Record<string, string> = { BD: 'Karachi', PK: 'Karachi', IN: 'Karachi', AF: 'Karachi', SA: 'Makkah', EG: 'Egypt', ID: 'Singapore', MY: 'Singapore', SG: 'Singapore', BN: 'Singapore', US: 'ISNA', CA: 'ISNA', IR: 'Tehran' };
            patch.calcMethod = methodByCountry[cc] || 'MWL';
            patch.asrSchool = ['BD','PK','IN','AF','TR'].includes(cc) ? 'hanafi' : 'shafi';
          }
          state.updateSettings(patch);
        }).catch(() => {});
    }, () => {}, { timeout: 10000, maximumAge: 600000, enableHighAccuracy: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // v38: Bangladesh location => Karachi + Hanafi (migrate saved MWL once)
  useEffect(() => {
    if (localStorage.getItem('qgBdMethodV38')) return;
    const s: any = state.settings;
    const name = `${s.customCityName || ''}`.toLowerCase();
    const inBd = s.cityId === 'dhaka' || name.includes('bangladesh') || name.includes('dhaka')
      || (s.customLat != null && s.customLng != null && s.customLat >= 20.5 && s.customLat <= 26.7 && s.customLng >= 88 && s.customLng <= 92.7);
    if (inBd) {
      localStorage.setItem('qgBdMethodV38', '1');
      if (s.calcMethod !== 'Karachi' || s.asrSchool !== 'hanafi') state.updateSettings({ calcMethod: 'Karachi', asrSchool: 'hanafi' } as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // v45: country-based Prayer Lock offset defaults, auto-selected once.
  // Existing installs with all offsets 0 (সাথে সাথে) get country defaults; later user changes persist.
  useEffect(() => {
    if (localStorage.getItem('qgLockDefaultsV45')) return;
    const s: any = state.settings;
    const offs = s.prayerLockOffsets || {};
    const allZeroOrMissing = LOCK_KEYS.every((k) => !offs[k]);
    localStorage.setItem('qgLockDefaultsV45', '1');
    if (allZeroOrMissing) state.updateSettings({ prayerLockOffsets: lockDefaultsFor(s) } as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // v55 jamaat: BD installs still on old offsets (30/75/30/10/45, lock AFTER
  // Asr jamaat) migrate to jamaat-5 defaults; seasonal recompute happens in
  // lockOffsetsCsvFor. Custom user choices are left untouched.
  useEffect(() => {
    if (localStorage.getItem('qgJamaatV55')) return;
    localStorage.setItem('qgJamaatV55', '1');
    const s: any = state.settings;
    const offs = s.prayerLockOffsets || {};
    const old = { fajr: 30, dhuhr: 75, asr: 30, maghrib: 10, isha: 45 } as Record<string, number>;
    if (LOCK_KEYS.every((k) => (offs[k] ?? old[k]) === old[k])) {
      state.updateSettings({ prayerLockOffsets: lockDefaultsFor(s) } as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // v55 lock20: auto Prayer Lock duration = 20 min for every prayer, auto-selected.
  // Existing installs that still carry the old 10-min auto value are corrected once;
  // a later manual chip choice (flagged in WorshipView) is respected.
  useEffect(() => {
    if (localStorage.getItem('qgLock20AutoV55')) return;
    localStorage.setItem('qgLock20AutoV55', '1');
    // Auto duration is fixed 20 and separate from manual lock-now choice:
    // preserve any old duration choice as the MANUAL minutes only.
    const oldMins = (state.settings as any).prayerLockMinutes;
    state.updateSettings({ prayerLockMinutes: 20, manualLockMinutes: (state.settings as any).manualLockMinutes || oldMins || 20 } as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Custom mosque jamaat -> native service (lock + auto-silence follow it
  // even if app blocking is off, so push regardless of prayerLockEnabled).
  useEffect(() => {
    try { (window as any).QirvoBridge?.setCustomJamaat?.(customJamaatCsv(state.settings as any)); } catch {}
  }, [JSON.stringify((state.settings as any).customJamaat || {}), (state.settings as any).jamaatMode]);

  // Native alarms follow the alarm list, location, calculation method and language.
  useEffect(() => {
    try { syncAlarms(state.settings); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(state.settings.alarms || []), state.settings.language, state.settings.cityId, state.settings.customLat, state.settings.customLng, state.settings.calcMethod, state.settings.asrSchool]);

  useEffect(() => {
    const check = () => { try { if (!document.hidden && (window as any).QirvoBridge?.consumeFajrWake?.()) state.recordFajrWake(); } catch {} };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep Prayer Lock times fresh for today (they were only pushed when toggled)
  useEffect(() => {
    const s = state.settings as any;
    if (!s.prayerLockEnabled) return;
    const city = CITY_PRESETS.find((c) => c.id === s.cityId) || CITY_PRESETS[0];
    const lat = s.customLat ?? city.lat;
    const lng = s.customLng ?? city.lng;
    const tz = s.customLat !== null && s.customLat !== undefined ? -new Date().getTimezoneOffset() / 60 : city.timezoneOffset;
    const times = calculatePrayerTimes(new Date(), lat, lng, tz, s.calcMethod, s.asrSchool);
    (window as any).QirvoBridge?.setPrayerLock(true, 20, lockOffsetsCsvFor(s, undefined, [times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha]), (s.prayerLockApps || []).join(','), [times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha].join(','));
    // Native daily recompute: location/method so lock stays correct even
    // if the app is not opened for days (season shift).
    try { (window as any).QirvoBridge?.setLockLocation?.(lat, lng, tz, s.calcMethod, s.asrSchool === 'hanafi', detectCountryCode(s), lockAutoOffsets(s)); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.settings.cityId, state.settings.customLat, state.settings.customLng, state.settings.calcMethod, state.settings.asrSchool, (state.settings as any).prayerLockMinutes, (state.settings as any).prayerLockEnabled, JSON.stringify((state.settings as any).prayerLockApps || []), JSON.stringify((state.settings as any).prayerLockOffsets || {}), JSON.stringify((state.settings as any).customJamaat || {}), (state.settings as any).jamaatMode]);

  const handleSplashDone = () => {
    setShowSplash(false);
    state.markLaunched();
  };

  const openSurah = (surah: number, ayah = 1) => {
    try { (window as any).__qgListScroll = document.getElementById('qg-scroll')?.scrollTop || 0; } catch {}
    setReaderSurah(surah);
    setReaderInitialAyah(ayah);
    setActiveTab('quran');
    scrollAppTop();
  };

  const openWorship = (view: WorshipSubView) => {
    setWorshipView(view);
    setReaderSurah(null);
    setActiveTab('worship');
    scrollAppTop();
  };

  // v51: native Exit Preview / lock exit returns here (Worship > Prayer Lock)
  useEffect(() => {
    (window as any).__qgOpenPrayerLock = () => {
      setShowSplash(false);
      setWorshipView('lock');
      setReaderSurah(null);
      setActiveTab('worship');
      scrollAppTop();
    };
    return () => { delete (window as any).__qgOpenPrayerLock; };
  }, []);

  const openLibrary = (view: LibrarySubView) => {
    setLibraryView(view);
    setReaderSurah(null);
    setActiveTab('library');
    scrollAppTop();
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    img: string;
  }> = [
    { id: 'home', img: '/icons/nav-home2.png', label: strings.navHome, icon: QGIconHome },
    { id: 'quran', img: '/icons/nav-quran.png', label: strings.navQuran, icon: QGIconQuran },
    { id: 'worship', img: '/icons/nav-worship.png', label: strings.navWorship, icon: QGIconMosque },
    { id: 'library', img: '/icons/nav-library.png', label: strings.navLibrary, icon: QGIconScroll },
    { id: 'settings', img: '/icons/nav-settings.png', label: strings.navSettings, icon: QGIconSliders },
  ];

  const handleNavClick = (id: AppTab) => {
    setActiveTab(id);
    setReaderSurah(null);
    setHubFocusSurah(null);
    scrollAppTop();
  };

  return (
    <div
      className="qg-app-shell flex flex-col"
      style={{ backgroundColor: 'var(--qg-bg)', color: 'var(--qg-text)' }}
    >
      {/* Opening Animated Quran Splash */}
      {showSplash && (
        <OpeningSplash
          isReturnLaunch={state.hasLaunchedBefore}
          skipLabel={strings.skip}
          tagline={strings.appTagline}
          onComplete={handleSplashDone}
        />
      )}

      {/* Reader: banner strip, only theme toggle. Elsewhere: clean top bar. */}
      {activeTab === 'quran' && readerSurah !== null ? null : (
      <header
        className="relative z-30 flex-none h-[52px] lg:h-[64px] border-b"
        style={{ backgroundColor: 'var(--qg-topbar-bg)', borderColor: 'var(--qg-border)' }}
      >
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setReaderSurah(null);
              setActiveTab('home');
            }}
            className="qg-logo-btn font-logo text-[34px] leading-none font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--qg-gold-bright)', textShadow: '0 2px 14px rgba(216,178,104,0.35)' }}
          >
            Qirvo<span style={{ color: 'var(--qg-glow)', textShadow: '0 0 16px rgba(94,242,165,0.55)' }}>Glow</span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-7" aria-label={state.settings.language === 'bn' ? 'প্রধান মেনু' : T("Primary navigation")}>
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer"
                  style={{
                    color: active ? 'var(--qg-gold-bright)' : 'var(--qg-text-muted)',
                    borderColor: active ? 'var(--qg-glow)' : 'transparent',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: gorgeous premium theme + language controls (Sheikh 2026-12-21) */}
          <div className="relative flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={state.settings.language === 'bn' ? 'আলো / অন্ধকার থিম বদলান' : T("Toggle light or dark theme")}
              onClick={() => state.updateSettings(toggleThemePatch(state.settings))}
              className="qg-header-theme-btn"
            >
              <span className="qg-header-theme-orb">
                {(state.settings.theme === 'light' || state.settings.theme === 'daylight') ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
              </span>
            </button>

            <button
              type="button"
              aria-label={state.settings.language === 'bn' ? 'ভাষা বদলান' : T("Change language")}
              aria-expanded={langMenuOpen}
              onClick={() => setLangMenuOpen((o) => !o)}
              className={`qg-header-lang-btn ${langMenuOpen ? 'qg-header-lang-btn-open' : ''}`}
            >
              <span className="qg-header-flag-disc">{LANGUAGES.find((l) => l.code === state.settings.language)?.flag}</span>
              <span className="qg-header-lang-code">{state.settings.language.toUpperCase()}</span>
              <ChevronDown className="qg-header-lang-chevron" />
            </button>

            {langMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangMenuOpen(false)} />
                <div className="qg-lang-menu" role="menu">
                  <div className="qg-lang-menu-head">
                    <span className="qg-lang-menu-ornament">❖ ☾ ❖</span>
                    <span className="qg-lang-menu-title">
                      <Globe className="w-4 h-4" />
                      {({en:'Language',bn:'ভাষা',ru:'Язык',es:'Idioma',ur:'زبان',hi:'भाषा',id:'Bahasa',tr:'Dil',fr:'Langue',ms:'Bahasa',ar:'اللغة'} as Record<string,string>)[state.settings.language] || 'Language'}
                    </span>
                    <span className="qg-lang-menu-count">{LANGUAGES.length}</span>
                  </div>
                  <div className="qg-lang-menu-list">
                  {LANGUAGES.map((l) => {
                    const selected = state.settings.language === l.code;
                    return (
                    <button
                      key={l.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        state.updateSettings({ language: l.code });
                        setLangMenuOpen(false);
                      }}
                      className={`qg-lang-item ${selected ? 'qg-lang-item-selected' : ''}`}
                    >
                      <span className="qg-lang-flag-disc">{l.flag}</span>
                      <span className="qg-lang-names">
                        <span className="qg-lang-native">{l.nativeName}</span>
                        <span className="qg-lang-english">{l.name}</span>
                      </span>
                      <span className="qg-lang-code">{l.code.toUpperCase()}</span>
                      {selected && <span className="qg-lang-check"><Check className="w-3.5 h-3.5" strokeWidth={3.2} /></span>}
                    </button>
                    );
                  })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      )}

      {/* Main Content */}
      <main id="qg-scroll" style={{ backgroundColor: 'var(--qg-bg)' }} className={`qg-scroll flex-1 w-full max-w-6xl mx-auto pt-5 sm:pt-7 ${activeTab === 'quran' && readerSurah !== null ? 'px-1.5 sm:px-6' : 'px-4 sm:px-6'}`}>
        {!isOnline && (
          <div
            className="mb-4 rounded-2xl px-4 py-2.5 border text-xs flex items-center gap-2"
            style={{
              backgroundColor: 'var(--qg-amber-soft)',
              borderColor: 'var(--qg-border-strong)',
              color: 'var(--qg-gold-bright)',
            }}
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            {state.settings.language === 'bn' ? 'অফলাইন মোড — কুরআন, নামাজ, কিবলা, আযকার ও হাদিস অফলাইনেও চলবে।' : T("Offline mode — core Quran, prayers, Qibla, adhkar, and hadith continue working seamlessly.")}
          </div>
        )}

        {activeTab === 'home' && (<div className={paneCls('home')} data-qg-active={activeTab === 'home' ? '1' : '0'} aria-hidden={activeTab !== 'home'}><HomeView
            settings={state.settings}
            strings={strings}
            lastRead={state.lastRead}
            progress={state.progress}
            onNavigateTab={handleNavClick}
            onOpenSurah={openSurah}
            onOpenWorship={openWorship}
            onOpenLibrary={openLibrary}
          /></div>)}

        {activeTab === 'quran' && readerSurah === null && (<div className={paneCls('quran')} data-qg-active={activeTab === 'quran' && readerSurah === null ? '1' : '0'} aria-hidden={activeTab !== 'quran' || readerSurah !== null}><QuranHub language={state.settings.language}
            strings={strings}
            lastRead={state.lastRead}
            bookmarks={state.bookmarks}
            notes={state.notes}
            onOpenSurah={openSurah}
            focusSurah={hubFocusSurah}
            onRemoveBookmark={(id) => {
              const target = state.bookmarks.find((b) => b.id === id);
              if (target) state.toggleBookmark(target);
            }}
          /></div>)}

        {activeTab === 'quran' && readerSurah !== null && (<>
<div className="relative pt-1 pb-2 mb-2 -mt-3">
          <div className="qg-dome-frame">
            <div className="qg-dome-inner h-[148px] sm:h-[168px]">
              <img decoding="sync" fetchPriority="high" src="/reader-banner.jpg" alt="" className="absolute inset-0 w-full h-full object-cover object-center" />
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(4,40,28,0.05), rgba(4,40,28,0) 45%, rgba(4,40,28,0.28))' }} />
            </div>
          </div>
          <button
            type="button"
            aria-label={state.settings.language === 'bn' ? 'আলো / অন্ধকার থিম বদলান' : T("Toggle light or dark theme")}
            onClick={() => state.updateSettings(toggleThemePatch(state.settings))}
            className="absolute top-7 right-3 z-10 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer border"
            style={{ color: '#f0d48a', backgroundColor: 'rgba(6,45,32,0.55)', borderColor: 'rgba(216,178,104,0.8)' }}
          >
            {(state.settings.theme === 'light' || state.settings.theme === 'daylight') ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>
</>)}
        {activeTab === 'quran' && readerSurah !== null && (
          <QuranReader
            surahNumber={readerSurah}
            initialAyah={readerInitialAyah}
            settings={state.settings}
            strings={strings}
            bookmarks={state.bookmarks}
            notes={state.notes}
            onBack={() => { const backTo = readerSurah; setHubFocusSurah(backTo); setReaderSurah(null); let tries = 0; const go = () => { const t = backTo ? document.getElementById(`qg-surah-${backTo}`) : null; if (t) { t.scrollIntoView({ block: 'center' }); } else if (tries++ < 40) setTimeout(go, 80); }; requestAnimationFrame(go); }}
            onSelectSurah={(num) => openSurah(num, 1)}
            onUpdateSettings={state.updateSettings}
            onToggleBookmark={state.toggleBookmark}
            onSaveNote={state.saveNote}
            onRecordReading={state.recordReading}
          />
        )}

        {activeTab === 'worship' && (<div className={paneCls('worship')} data-qg-active={activeTab === 'worship' ? '1' : '0'} aria-hidden={activeTab !== 'worship'}><WorshipView
            subView={worshipView}
            onChangeSubView={setWorshipView}
            settings={state.settings}
            strings={strings}
            progress={state.progress}
            onUpdateSettings={state.updateSettings}
            onAddDhikrHistory={state.addDhikrHistory}
            onRecordFajrWake={state.recordFajrWake}
            onRecordQuizResult={state.recordQuizResult}
          /></div>)}

        {activeTab === 'library' && (<div className={paneCls('library')} data-qg-active={activeTab === 'library' ? '1' : '0'} aria-hidden={activeTab !== 'library'}><LibraryView
            subView={libraryView}
            onChangeSubView={setLibraryView}
            settings={state.settings}
            strings={strings}
            progress={state.progress}
            onToggleFavoriteDua={state.toggleFavoriteDua}
            onToggleBookmarkHadith={state.toggleBookmarkHadith}
            onIncrementAdhkarCount={state.incrementAdhkarCount}
            onToggleFastedDay={state.toggleFastedDay}
          /></div>)}

        {activeTab === 'settings' && (<div className={paneCls('settings')} data-qg-active={activeTab === 'settings' ? '1' : '0'} aria-hidden={activeTab !== 'settings'}><SettingsView
            settings={state.settings}
            strings={strings}
            onUpdateSettings={state.updateSettings}
            onExportBackup={state.exportBackupJson}
            onImportBackup={state.importBackupJson}
            onReplayOpening={() => setShowSplash(true)}
          /></div>)}
      </main>

      {/* Mobile Bottom Navigation Bar (56px, total sticky height 108px < 15% of 844px) */}
      <nav
        aria-label={state.settings.language === 'bn' ? 'নিচের মেনু' : T("Mobile navigation")}
        className="qg-bottom-nav lg:hidden fixed z-30 grid grid-cols-5 items-center"
      >
        {/* Sheikh 2026-12-21: active pill (like the Home tile in his
            chosen design) slides to whichever tab is selected. */}
        <span
          aria-hidden="true"
          className="qg-nav-active-pill"
          style={{ transform: `translateX(calc(${Math.max(0, navItems.findIndex((i) => i.id === activeTab))} * (100% + 8px)))` }}
        />
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onPointerDown={(e) => { e.preventDefault(); handleNavClick(item.id); }}
              onClick={(e) => e.preventDefault()}
              className={`qg-nav-btn relative flex flex-col items-center justify-center gap-0.5 min-h-[52px] cursor-pointer ${active ? 'qg-nav-btn-active' : ''}`}
            >
              <img src={item.img} alt="" draggable={false} decoding="async" className={item.id === 'home' ? 'qg-nav-home-icon' : 'qg-nav-icon'} style={{ opacity: active ? 1 : 0.95 }} />
              <span className="qg-nav-label truncate max-w-[72px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
