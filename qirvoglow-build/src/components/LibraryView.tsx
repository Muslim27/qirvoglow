import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T } from '../lib/ui';
import { BookMarked, BookOpen, Bookmark, Calculator, Check, Copy, Heart, Moon, Pause, Play, Search, Shield, Sun, Volume2 } from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { DUAS, DUA_CATEGORIES } from '../data/duas';
import { DUA_CATEGORY_LABELS, duaSearchText, duaTitle, duaTranslation, duaUi } from '../data/duaI18n';
import { HADITH_LIST } from '../data/hadith';
import {
  CITY_PRESETS,
  GOLD_NISAB_GRAMS,
  HIJRI_MONTHS_BN,
  SILVER_NISAB_GRAMS,
  bnDigits,
  calculatePrayerTimes,
  calculateZakat,
  formatPrayerHour,
  gregorianToHijri,
} from '../lib/islamicMath';

const SOURCE_BN: Record<string, string> = {
  'Sahih al-Bukhari': 'সহীহ বুখারী', 'Sahih Muslim': 'সহীহ মুসলিম',
  'Sunan Abu Dawud': 'সুনান আবু দাউদ', 'Abu Dawud': 'আবু দাউদ',
  'Jami` at-Tirmidhi': 'জামে তিরমিযী', 'Riyad as-Salihin': 'রিয়াদুস সালেহীন',
};
function sourceBn(source: string): string {
  let out = source;
  for (const [en, b] of Object.entries(SOURCE_BN)) out = out.split(en).join(b);
  return bnDigits(out.replace('times', 'বার'));
}
const HADITH_TOPIC_BN: Record<string, string> = {
  Intentions: 'নিয়ত', Quran: 'কুরআন', Consistency: 'নিয়মিত আমল', Purity: 'পবিত্রতা',
  Sincerity: 'ইখলাস', Dhikr: 'যিকির', Kindness: 'দয়া', Knowledge: 'জ্ঞান', Mercy: 'রহমত',
  'Quran Recitation': 'কুরআন তিলাওয়াত',
};
const NARRATOR_BN: Record<string, string> = {
  'Umar ibn al-Khattab (RA)': 'উমর ইবনুল খাত্তাব (রা.)', 'Uthman ibn Affan (RA)': 'উসমান ইবনে আফফান (রা.)',
  'Aisha (RA)': 'আয়েশা (রা.)', 'Abu Malik al-Ashari (RA)': 'আবু মালিক আল-আশআরী (রা.)',
  'Abu Hurairah (RA)': 'আবু হুরায়রা (রা.)', 'Abdullah ibn Amr (RA)': 'আব্দুল্লাহ ইবনে আমর (রা.)',
  'Abdullah ibn Masud (RA)': 'আব্দুল্লাহ ইবনে মাসউদ (রা.)', 'Abu Dharr (RA)': 'আবু যার (রা.)',
};
import { playBeadTuk, speakArabic, triggerHaptic } from '../lib/sound';
import { cleanAyahText } from '../lib/quranApi';
import { translitInScript } from '../lib/translitScript';
import type { AppSettings, DuaItem, LibrarySubView, UserProgress } from '../types';

interface LibraryViewProps {
  subView: LibrarySubView;
  onChangeSubView: (view: LibrarySubView) => void;
  settings: AppSettings;
  strings: TranslationStrings;
  progress: UserProgress;
  onToggleFavoriteDua: (id: string) => void;
  onToggleBookmarkHadith: (id: string) => void;
  onIncrementAdhkarCount: (id: string, target: number) => void;
  onToggleFastedDay: (dateKey: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  subView,
  onChangeSubView,
  settings,
  strings,
  progress,
  onToggleFavoriteDua,
  onToggleBookmarkHadith,
  onIncrementAdhkarCount,
  onToggleFastedDay,
}) => {
  const [speakingDua, setSpeakingDua] = useState<string | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const duaTimerRef = useRef<number | null>(null);
  const [speakWord, setSpeakWord] = useState(-1);
  const [adhkarTab, setAdhkarTab] = useState<'morning' | 'evening'>('morning');
  const [duaCategory, setDuaCategory] = useState<DuaItem['category'] | 'all' | 'favorites'>('all');
  const [duaSearch, setDuaSearch] = useState('');
  const [hadithCollection, setHadithCollection] = useState<string>('all');
  const [hadithSearch, setHadithSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // v55 adhkar scroll: render cards in small chunks grown by a sentinel
  // far below the fold; all cards + word spans at once blanked tiles.
  const [visibleCards, setVisibleCards] = useState(12); // v56: pre-render more during splash warm-up, first scroll smooth
  const cardSentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { setVisibleCards(6); }, [subView, adhkarTab, duaCategory, duaSearch, hadithCollection, hadithSearch]);
  useEffect(() => {
    const el = cardSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { const grow=()=>setVisibleCards((v)=>v+6); if('requestIdleCallback' in window) (window as any).requestIdleCallback(grow,{timeout:400}); else setTimeout(grow,120); }
    }, { root: document.getElementById('qg-scroll'), rootMargin: '2400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [subView, adhkarTab, duaCategory, duaSearch, hadithCollection, hadithSearch, visibleCards]);

  // Zakat inputs
  const [zakat, setZakat] = useState({
    cash: 0,
    bankSavings: 0,
    goldValue: 0,
    silverValue: 0,
    investments: 0,
    businessInventory: 0,
    receivables: 0,
    debtsDue: 0,
    goldPricePerGram: settings.language === 'bn' ? 13000 : 92,
    silverPricePerGram: settings.language === 'bn' ? 210 : 1.08,
    standard: 'gold' as 'gold' | 'silver',
  });

  useEffect(() => {
    setZakat((z) => {
      if (settings.language === 'bn' && z.goldPricePerGram < 1000) return { ...z, goldPricePerGram: 13000, silverPricePerGram: 210 };
      if (settings.language !== 'bn' && z.goldPricePerGram > 1000) return { ...z, goldPricePerGram: 92, silverPricePerGram: 1.08 };
      return z;
    });
  }, [settings.language]);

  const activeCity = CITY_PRESETS.find((c) => c.id === settings.cityId) || CITY_PRESETS[0];
  const lat = settings.customLat ?? activeCity.lat;
  const lng = settings.customLng ?? activeCity.lng;
  const tzOffset = settings.customLat !== null ? -new Date().getTimezoneOffset() / 60 : activeCity.timezoneOffset;

  const today = new Date();
  const hijriToday = gregorianToHijri(today, settings.hijriAdjustment);
  const prayerTimes = calculatePrayerTimes(today, lat, lng, tzOffset, settings.calcMethod, settings.asrSchool);
  const zakatResult = useMemo(() => calculateZakat(zakat), [zakat]);

  const adhkarList = useMemo(
    () => DUAS.filter((d) => d.category === adhkarTab),
    [adhkarTab]
  );

  const filteredDuas = useMemo(() => {
    const q = duaSearch.trim().toLowerCase();
    return DUAS.filter((d) => {
      if (duaCategory === 'favorites' && !progress.favoriteDuas.includes(d.id)) return false;
      if (duaCategory !== 'all' && duaCategory !== 'favorites' && d.category !== duaCategory) return false;
      if (!q) return true;
      return duaSearchText(d).includes(q);
    });
  }, [duaCategory, duaSearch, progress.favoriteDuas]);

  const filteredHadiths = useMemo(() => {
    const q = hadithSearch.trim().toLowerCase();
    return HADITH_LIST.filter((h) => {
      if (hadithCollection === 'bookmarked' && !progress.bookmarkedHadiths.includes(h.id)) return false;
      if (hadithCollection !== 'all' && hadithCollection !== 'bookmarked' && h.collection !== hadithCollection) return false;
      if (!q) return true;
      return (
        h.translationEn.toLowerCase().includes(q) ||
        h.topic.toLowerCase().includes(q) ||
        h.narrator.toLowerCase().includes(q) ||
        h.collectionName.toLowerCase().includes(q)
      );
    });
  }, [hadithCollection, hadithSearch, progress.bookmarkedHadiths]);

  const subTabs: Array<{ id: LibrarySubView; label: string; Icon: typeof Sun }> = [
    { id: 'adhkar', label: strings.morningEveningAdhkar, Icon: Sun },
    { id: 'hisnul', label: strings.hisnulMuslim, Icon: Shield },
    { id: 'hadith', label: strings.hadith, Icon: BookMarked },
    { id: 'calendar', label: strings.ramadanMode, Icon: Moon },
    { id: 'zakat', label: strings.zakatCalculator, Icon: Calculator },
  ];


  const stopDuaAudio = () => {
    if (duaAudioRef.current) { duaAudioRef.current.pause(); duaAudioRef.current = null; }
    if (duaTimerRef.current) { window.clearInterval(duaTimerRef.current); duaTimerRef.current = null; }
    (window as any).QirvoBridge?.stopSpeak?.();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeakingDua(null);
    setSpeakWord(-1);
  };

  const duaGenRef = useRef(0);
  const toggleDuaAudio = (dua: DuaItem) => {
    if (speakingDua === dua.id) { duaGenRef.current++; stopDuaAudio(); return; }
    stopDuaAudio();
    const gen = ++duaGenRef.current;
    const words = dua.arabic.split(/\s+/).length;
    const done0 = progress.adhkarCompletedCounts[dua.id] || 0;
    let repeats = dua.count - done0;
    if (repeats <= 0) { onIncrementAdhkarCount(dua.id, dua.count); repeats = dua.count; }
    setSpeakingDua(dua.id);
    let played = 0;
    const playOnce = () => {
      if (duaGenRef.current !== gen) return;
      setSpeakWord(0);
      const finishOne = () => {
        if (duaGenRef.current !== gen) return;
        played++;
        onIncrementAdhkarCount(dua.id, dua.count);
        playBeadTuk(played >= repeats);
        if (played < repeats) { window.setTimeout(playOnce, 700); }
        else stopDuaAudio();
      };
      if (['m1', 'm2', 'm3', 'm4', 'm5', 'e1', 'e2', 'e3'].includes(dua.id)) {
        const a = new Audio(`/audio/${dua.id}.mp3`); a.playbackRate = 1;
        duaAudioRef.current = a;
        a.ontimeupdate = () => {
          if (a.duration > 0) { const w = Math.min(words - 1, Math.floor((a.currentTime / a.duration) * words)); setSpeakWord((prev) => (prev === w ? prev : w)); }
        };
        a.onended = finishOne;
        a.onerror = () => { if (duaGenRef.current === gen) stopDuaAudio(); };
        a.play().catch(() => { if (duaGenRef.current === gen) { speakArabic(dua.arabic, 0.8, (settings as any).ttsVoice === 'female'); window.setTimeout(finishOne, words * 650); } });
      } else {
        speakArabic(dua.arabic, 0.8, (settings as any).ttsVoice === 'female');
        let i = 0;
        if (duaTimerRef.current) window.clearInterval(duaTimerRef.current);
        duaTimerRef.current = window.setInterval(() => {
          if (duaGenRef.current !== gen) { if (duaTimerRef.current) window.clearInterval(duaTimerRef.current); return; }
          i++;
          if (i >= words) { if (duaTimerRef.current) window.clearInterval(duaTimerRef.current); finishOne(); }
          else setSpeakWord(i);
        }, 650);
      }
    };
    playOnce();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch { /* ignore */ }
  };

  return (
    <div className="qg-enter qg-library space-y-5 pb-20">
      {/* Segmented Navigation */}
      <div
        className="qg-lib-tabbar flex items-center gap-1 p-1.5 overflow-x-auto"
        style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
      >
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { document.getElementById('qg-scroll')?.scrollTo(0, 0); onChangeSubView(t.id); }}
            className={`qg-lib-tab ${subView === t.id ? 'qg-lib-tab-active' : ''} flex-1 min-w-fit px-3.5 whitespace-nowrap cursor-pointer`}
            style={{
              backgroundColor: subView === t.id ? 'var(--qg-gold-soft)' : 'transparent',
              color: subView === t.id ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
            }}
          >
            <t.Icon className="w-4 h-4 shrink-0" />
            {t.label}
          </button>
        ))}
      </div>

      {/* ================= MORNING & EVENING ADHKAR ================= */}
      {subView === 'adhkar' && (
        <div className="qg-enter max-w-3xl mx-auto space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAdhkarTab('morning')}
              className={`qg-lib-daybtn qg-lib-morning ${adhkarTab === 'morning' ? 'qg-lib-daybtn-active' : ''}`}
              style={{
                borderColor: adhkarTab === 'morning' ? 'var(--qg-gold)' : 'var(--qg-border)',
                backgroundColor: adhkarTab === 'morning' ? 'var(--qg-gold-soft)' : 'var(--qg-bg-elevated)',
                color: adhkarTab === 'morning' ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
              }}
            >
              <Sun className="w-4 h-4" />
              {DUA_CATEGORY_LABELS.morning[settings.language] || (settings.language === 'bn' ? 'সকালের আযকার' : T("Morning Adhkar"))}
            </button>
            <button
              type="button"
              onClick={() => setAdhkarTab('evening')}
              className={`qg-lib-daybtn qg-lib-evening ${adhkarTab === 'evening' ? 'qg-lib-daybtn-active' : ''}`}
              style={{
                borderColor: adhkarTab === 'evening' ? 'var(--qg-glow)' : 'var(--qg-border)',
                backgroundColor: adhkarTab === 'evening' ? 'var(--qg-glow-soft)' : 'var(--qg-bg-elevated)',
                color: adhkarTab === 'evening' ? 'var(--qg-glow)' : 'var(--qg-text-muted)',
              }}
            >
              <Moon className="w-4 h-4" />
              {DUA_CATEGORY_LABELS.evening[settings.language] || (settings.language === 'bn' ? 'সন্ধ্যার আযকার' : T("Evening Adhkar"))}
            </button>
          </div>

          {adhkarList.slice(0, visibleCards).map((dua) => {
            const done = progress.adhkarCompletedCounts[dua.id] || 0;
            const complete = done >= dua.count;
            return (
              <article
                key={dua.id}
                className={`qg-cv-card qg-lib-card ${complete ? 'qg-lib-card-done' : ''} rounded-3xl p-5 sm:p-6 border space-y-4`}
                style={{ borderColor: complete ? 'var(--qg-glow)' : 'var(--qg-border)' }}
              >
                <div className="qg-lib-ornament" aria-hidden="true">❖ ☾ ❖</div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="qg-lib-title font-bold text-base" style={{ color: 'var(--qg-text)' }}>
                      {duaTitle(dua, settings.language)}
                    </h3>
                    <p className="qg-lib-source">
                      {settings.language === 'bn' ? sourceBn(dua.source) : dua.source}
                    </p>
                  </div>
                  {dua.count > 1 && <span className="qg-lib-count-badge">×{settings.language === 'bn' ? bnDigits(dua.count) : dua.count}</span>}
                </div>
                <p className="qg-lib-arabic font-quran-uthmani text-[30px] sm:text-[34px] leading-[2.05] text-right" dir="rtl" style={{ color: 'var(--qg-text)' }}>
                  {speakingDua === dua.id
                    ? cleanAyahText(dua.arabic).split(/\s+/).map((w, i) => (
                        <span key={i} style={speakWord === i ? { color: '#00c853', backgroundColor: 'rgba(0,230,118,0.14)', borderRadius: 8, padding: '0 4px' } : undefined}>{w} </span>
                      ))
                    : cleanAyahText(dua.arabic)}
                </p>
                <p className="qg-lib-translit text-[13px] italic leading-relaxed" style={{ color: 'var(--qg-gold)' }}>
                  {translitInScript(dua.transliteration, settings.language)}
                </p>
                <p className={`text-sm leading-relaxed ${settings.language === 'bn' ? 'font-bengali' : ''}`} style={{ color: 'var(--qg-text-muted)' }}>
                  {duaTranslation(dua, settings.language)}
                </p>

                <div className={`qg-listen-pill flex items-center justify-center gap-3 px-4 py-2 mx-auto w-fit ${speakingDua === dua.id ? 'qg-eq-playing' : ''}`}>
                  <span className="flex items-end gap-[3px] h-4">{[0,1,2,3,4].map((i)=>(<span key={i} className="w-[3px] rounded-full qg-eq-bar" style={{ height: `${6+i*2}px`, backgroundColor: '#00a152', animationDelay: `${i*0.12}s` }} />))}</span>
                  <button type="button" aria-label={speakingDua === dua.id ? duaUi('stop', settings.language) : duaUi('listen', settings.language)} onClick={() => toggleDuaAudio(dua)} className="qg-play-disc">
                    {speakingDua === dua.id ? <Pause className="w-[18px] h-[18px]" fill="currentColor" strokeWidth={0} /> : <Play className="w-[18px] h-[18px] ml-0.5" fill="currentColor" strokeWidth={0} />}
                  </button>
                  <span className="text-xs font-bold" style={{ color: 'var(--qg-text)' }}>{speakingDua === dua.id ? duaUi('stop', settings.language) : duaUi('listen', settings.language)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playBeadTuk(done + 1 >= dua.count);
                    triggerHaptic(14);
                    onIncrementAdhkarCount(dua.id, dua.count);
                  }}
                  className={`qg-tap-count w-full min-h-[52px] font-mono-num text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer ${complete ? 'qg-tap-done' : ''}`}
                  style={{
                    backgroundColor: complete ? 'var(--qg-glow)' : 'var(--qg-gold-soft)',
                    color: complete ? '#041410' : 'var(--qg-gold)',
                  }}
                >
                  {complete ? <Check className="w-4 h-4" /> : null}
                  {complete ? `${duaUi('completed', settings.language)} (${dua.count}/${dua.count})` : `${duaUi('tapCount', settings.language)} · ${done} / ${dua.count}`}
                </button>
              </article>
            );
          })}
          {visibleCards < adhkarList.length && <div ref={cardSentinelRef} aria-hidden="true" style={{ height: 1 }} />}
        </div>
      )}

      {/* ================= HISNUL MUSLIM DUAS ================= */}
      {subView === 'hisnul' && (
        <div className="qg-enter space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="qg-lib-search-icon w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--qg-text-subtle)' }} />
              <input
                type="search"
                value={duaSearch}
                onChange={(e) => setDuaSearch(e.target.value)}
                placeholder={strings.searchDuas}
                className="qg-lib-search-input w-full pl-11 pr-4 text-sm outline-none"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setDuaCategory('all')}
                className={`qg-lib-chip ${duaCategory === 'all' ? 'qg-lib-chip-active' : ''} whitespace-nowrap cursor-pointer`}
                style={{
                  borderColor: duaCategory === 'all' ? 'var(--qg-gold)' : 'var(--qg-border)',
                  color: duaCategory === 'all' ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                }}
              >
                {duaUi('all', settings.language)}
              </button>
              <button
                type="button"
                onClick={() => setDuaCategory('favorites')}
                className={`qg-lib-chip ${duaCategory === 'favorites' ? 'qg-lib-chip-active' : ''} whitespace-nowrap cursor-pointer`}
                style={{
                  borderColor: duaCategory === 'favorites' ? 'var(--qg-glow)' : 'var(--qg-border)',
                  color: duaCategory === 'favorites' ? 'var(--qg-glow)' : 'var(--qg-text-muted)',
                }}
              >
                {strings.favorites} ({progress.favoriteDuas.length})
              </button>
              {DUA_CATEGORIES.filter((c) => c.id !== 'morning' && c.id !== 'evening').map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setDuaCategory(c.id)}
                  className={`qg-lib-chip ${duaCategory === c.id ? 'qg-lib-chip-active' : ''} whitespace-nowrap cursor-pointer`}
                  style={{
                    borderColor: duaCategory === c.id ? 'var(--qg-gold)' : 'var(--qg-border)',
                    color: duaCategory === c.id ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                  }}
                >
                  {DUA_CATEGORY_LABELS[c.id]?.[settings.language] || (settings.language === 'bn' ? c.labelBn : c.labelEn)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDuas.slice(0, visibleCards).map((dua) => {
              const isFav = progress.favoriteDuas.includes(dua.id);
              return (
                <article
                  key={dua.id}
                  className="qg-cv-card qg-lib-card rounded-3xl p-5 border space-y-3"
                  style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="qg-lib-title font-bold text-[15px]" style={{ color: 'var(--qg-text)' }}>
                        {duaTitle(dua, settings.language)}
                      </h3>
                      <span className="qg-lib-source">{settings.language === 'bn' ? sourceBn(dua.source) : dua.source}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`${duaUi('favorite', settings.language)}: ${duaTitle(dua, settings.language)}`}
                        onClick={() => onToggleFavoriteDua(dua.id)}
                        className="qg-lib-iconbtn cursor-pointer"
                        style={{ color: isFav ? 'var(--qg-gold)' : 'var(--qg-text-subtle)' }}
                      >
                        <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        aria-label={`${duaUi('copy', settings.language)}: ${duaTitle(dua, settings.language)}`}
                        onClick={() => handleCopy(dua.id, `${dua.arabic}\n${translitInScript(dua.transliteration, settings.language)}\n${duaTranslation(dua, settings.language)}`)}
                        className="qg-lib-iconbtn cursor-pointer"
                        style={{ color: 'var(--qg-text-subtle)' }}
                      >
                        {copiedId === dua.id ? <Check className="w-4 h-4" style={{ color: 'var(--qg-glow)' }} /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <p className="qg-lib-arabic font-quran-uthmani text-[30px] sm:text-[34px] leading-[2.05] text-right" dir="rtl" style={{ color: 'var(--qg-text)' }}>
                    {cleanAyahText(dua.arabic)}
                  </p>
                  <p className="qg-lib-translit text-[13px] italic leading-relaxed" style={{ color: 'var(--qg-gold)' }}>{translitInScript(dua.transliteration, settings.language)}</p>
                  <p className={`text-sm leading-relaxed ${settings.language === 'bn' ? 'font-bengali' : ''}`} style={{ color: 'var(--qg-text-muted)' }}>
                    {duaTranslation(dua, settings.language)}
                  </p>
                </article>
              );
            })}
          </div>
          {visibleCards < filteredDuas.length && <div ref={cardSentinelRef} aria-hidden="true" style={{ height: 1 }} />}
        </div>
      )}

      {/* ================= HADITH COLLECTION ================= */}
      {subView === 'hadith' && (
        <div className="qg-enter space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {[
                { id: 'all', label: settings.language === 'bn' ? 'সব' : T("All") },
                { id: 'bukhari', label: settings.language === 'bn' ? 'বুখারী' : T("Bukhari") },
                { id: 'muslim', label: settings.language === 'bn' ? 'মুসলিম' : T("Muslim") },
                { id: 'tirmidhi', label: settings.language === 'bn' ? 'তিরমিযী' : T("Tirmidhi") },
                { id: 'abudawud', label: settings.language === 'bn' ? 'আবু দাউদ' : T("Abu Dawud") },
                { id: 'riyadh', label: settings.language === 'bn' ? 'রিয়াদুস সালেহীন' : T("Riyad as-Salihin") },
                { id: 'bookmarked', label: settings.language === 'bn' ? `সংরক্ষিত (${progress.bookmarkedHadiths.length})` : T("Saved ({0})", progress.bookmarkedHadiths.length) },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setHadithCollection(c.id)}
                  className={`qg-lib-chip ${hadithCollection === c.id ? 'qg-lib-chip-active' : ''} whitespace-nowrap cursor-pointer`}
                  style={{
                    borderColor: hadithCollection === c.id ? 'var(--qg-gold)' : 'var(--qg-border)',
                    color: hadithCollection === c.id ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search className="qg-lib-search-icon w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--qg-text-subtle)' }} />
              <input
                type="search"
                value={hadithSearch}
                onChange={(e) => setHadithSearch(e.target.value)}
                placeholder={settings.language === 'bn' ? 'হাদিস খুঁজুন…' : T("Search hadith…")}
                className="qg-lib-search-input w-full pl-11 pr-4 text-sm outline-none"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredHadiths.slice(0, visibleCards).map((h) => {
              const saved = progress.bookmarkedHadiths.includes(h.id);
              return (
                <article
                  key={h.id}
                  className="qg-cv-card qg-lib-card rounded-3xl p-6 border space-y-3.5"
                  style={{ borderColor: 'var(--qg-border)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="qg-lib-source">
                      {settings.language === 'bn' ? `${sourceBn(h.collectionName)} · #${bnDigits(h.number)} · ${HADITH_TOPIC_BN[h.topic] || h.topic}` : `${h.collectionName} · #${h.number} · ${h.topic}`}
                    </div>
                    <button
                      type="button"
                      aria-label={settings.language === 'bn' ? `হাদিস সংরক্ষণ করুন ${sourceBn(h.collectionName)} ${bnDigits(h.number)}` : T("Bookmark hadith {0} {1}", h.collectionName, h.number)}
                      onClick={() => onToggleBookmarkHadith(h.id)}
                      className="qg-lib-iconbtn cursor-pointer"
                      style={{ color: saved ? 'var(--qg-gold)' : 'var(--qg-text-subtle)' }}
                    >
                      <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <p className="qg-lib-arabic font-quran-uthmani text-[30px] sm:text-[34px] leading-[2.05] text-right" dir="rtl" style={{ color: 'var(--qg-text)' }}>
                    {cleanAyahText(h.arabic)}
                  </p>
                  <p className={`text-sm leading-relaxed ${settings.language === 'bn' ? 'font-bengali' : ''}`} style={{ color: 'var(--qg-text-muted)' }}>
                    “{settings.language === 'bn' ? h.translationBn : h.translationEn}”
                  </p>
                  <div className="text-xs" style={{ color: 'var(--qg-text-subtle)' }}>
                    {settings.language === 'bn' ? `বর্ণনায়: ${NARRATOR_BN[h.narrator] || h.narrator}` : T("Narrated by {0}", h.narrator)}
                  </div>
                </article>
              );
            })}
          </div>
          {visibleCards < filteredHadiths.length && <div ref={cardSentinelRef} aria-hidden="true" style={{ height: 1 }} />}
        </div>
      )}

      {/* ================= HIJRI CALENDAR & RAMADAN MODE ================= */}
      {subView === 'calendar' && (
        <div className="qg-enter max-w-3xl mx-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="qg-lib-hero sm:col-span-2 rounded-3xl p-6 border" style={{ borderColor: 'var(--qg-border-strong)' }}>
              <span className="text-xs font-medium" style={{ color: 'var(--qg-glow)' }}>
                {strings.hijriCalendar}
              </span>
              <h2 className="mt-1 font-display text-4xl font-semibold" style={{ color: 'var(--qg-gold-bright)' }}>
                {settings.language === 'bn' ? `${bnDigits(hijriToday.day)} ${HIJRI_MONTHS_BN[hijriToday.month - 1]} ${bnDigits(hijriToday.year)} হিজরি` : T("{0} {1} {2} AH", hijriToday.day, T(hijriToday.monthName), hijriToday.year)}
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--qg-text-muted)' }}>
                {today.toLocaleDateString(settings.language === 'bn' ? 'bn-BD' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="qg-lib-card rounded-3xl p-6 border space-y-3" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
              <div>
                <span className="text-[11px] block" style={{ color: 'var(--qg-text-subtle)' }}>{strings.sehriEnds}</span>
                <span className="font-mono-num text-xl font-semibold" style={{ color: 'var(--qg-text)' }}>
                  {formatPrayerHour(prayerTimes.sehriEnd, settings.use24Hour, settings.language)}
                </span>
              </div>
              <div>
                <span className="text-[11px] block" style={{ color: 'var(--qg-text-subtle)' }}>{strings.iftarTime}</span>
                <span className="font-mono-num text-xl font-semibold" style={{ color: 'var(--qg-glow)' }}>
                  {formatPrayerHour(prayerTimes.maghrib, settings.use24Hour, settings.language)}
                </span>
              </div>
            </div>
          </div>

          {/* 30-Day Ramadan Fasting Tracker */}
          <div className="qg-lib-card rounded-3xl p-6 border space-y-4" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base" style={{ color: 'var(--qg-text)' }}>
                {settings.language === 'bn' ? 'রমজানের রোজার হিসাব' : T("Ramadan Fasting Tracker")}
              </h3>
              <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--qg-glow)' }}>
                {settings.language === 'bn' ? `${bnDigits(progress.fastedDays.length)} / ${bnDigits(30)} দিন` : T("{0} / 30 days", progress.fastedDays.length)}
              </span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
              {Array.from({ length: 30 }).map((_, i) => {
                const day = i + 1;
                const key = `ramadan-${hijriToday.year}-${day}`;
                const fasted = progress.fastedDays.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      triggerHaptic(12);
                      onToggleFastedDay(key);
                    }}
                    className={`qg-lib-day ${fasted ? 'qg-lib-day-fasted' : ''}`}
                    style={{
                      backgroundColor: fasted ? 'var(--qg-glow-soft)' : 'var(--qg-surface)',
                      borderColor: fasted ? 'var(--qg-glow)' : 'var(--qg-border)',
                      color: fasted ? 'var(--qg-glow)' : 'var(--qg-text-muted)',
                    }}
                  >
                    {fasted ? <Check className="w-4 h-4" /> : settings.language === 'bn' ? bnDigits(day) : day}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= ZAKAT CALCULATOR ================= */}
      {subView === 'zakat' && (
        <div className="qg-enter max-w-3xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="qg-lib-card lg:col-span-7 rounded-3xl p-6 border space-y-4" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
            <h2 className="font-display text-3xl font-semibold" style={{ color: 'var(--qg-text)' }}>
              {strings.zakatCalculator}
            </h2>
            <div className="flex gap-2">
              {(['gold', 'silver'] as const).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => setZakat((z) => ({ ...z, standard: std }))}
                  className={`qg-lib-chip qg-lib-std ${zakat.standard === std ? 'qg-lib-chip-active' : ''}`}
                  style={{
                    borderColor: zakat.standard === std ? 'var(--qg-gold)' : 'var(--qg-border)',
                    backgroundColor: zakat.standard === std ? 'var(--qg-gold-soft)' : 'transparent',
                    color: zakat.standard === std ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                  }}
                >
                  {std === 'gold' ? `${settings.language === 'bn' ? 'সোনা' : T("Gold")} (${settings.language === 'bn' ? bnDigits(GOLD_NISAB_GRAMS) : GOLD_NISAB_GRAMS}g)` : `${settings.language === 'bn' ? 'রুপা' : T("Silver")} (${settings.language === 'bn' ? bnDigits(SILVER_NISAB_GRAMS) : SILVER_NISAB_GRAMS}g)`}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['cash', settings.language === 'bn' ? 'হাতে নগদ টাকা' : T("Cash on Hand")],
                  ['bankSavings', settings.language === 'bn' ? 'ব্যাংকে জমানো টাকা' : T("Bank Savings")],
                  ['goldValue', settings.language === 'bn' ? 'সোনার মূল্য' : T("Gold Value")],
                  ['silverValue', settings.language === 'bn' ? 'রুপার মূল্য' : T("Silver Value")],
                  ['investments', settings.language === 'bn' ? 'শেয়ার ও বিনিয়োগ' : T("Shares & Investments")],
                  ['businessInventory', settings.language === 'bn' ? 'ব্যবসার মালামাল' : T("Business Inventory")],
                  ['receivables', settings.language === 'bn' ? 'পাওনা টাকা' : T("Money Owed to You")],
                  ['debtsDue', settings.language === 'bn' ? 'দেনা (শোধ করতে হবে)' : T("Short-Term Debts Due")],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="space-y-1 block">
                  <span style={{ color: 'var(--qg-text-muted)' }}>{label}</span>
                  <input
                    type="number"
                    min={0}
                    value={zakat[field] || ''}
                    onChange={(e) => setZakat((z) => ({ ...z, [field]: Number(e.target.value) || 0 }))}
                    className="qg-lib-input w-full px-3.5 font-mono-num text-sm outline-none"
                    style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
                    placeholder="0"
                  />
                </label>
              ))}
              {(
                [
                  ['goldPricePerGram', settings.language === 'bn' ? 'প্রতি গ্রাম সোনার দাম (৳)' : T("Gold price per gram ($)")],
                  ['silverPricePerGram', settings.language === 'bn' ? 'প্রতি গ্রাম রুপার দাম (৳)' : T("Silver price per gram ($)")],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="space-y-1 block">
                  <span style={{ color: 'var(--qg-gold)' }}>{label}</span>
                  <input
                    type="number"
                    min={0}
                    value={zakat[field] || ''}
                    onChange={(e) => setZakat((z) => ({ ...z, [field]: Number(e.target.value) || 0 }))}
                    className="qg-lib-input w-full px-3.5 font-mono-num text-sm outline-none"
                    style={{ borderColor: 'var(--qg-border-strong)', color: 'var(--qg-text)' }}
                    placeholder="0"
                  />
                </label>
              ))}
            </div>
            <p className="text-[11px]" style={{ color: 'var(--qg-text-subtle)' }}>
              {settings.language === 'bn' ? 'নিসাবের হিসাবের জন্য আজকের বাজারদর বসান।' : T("Enter today’s market price for an accurate Nisab.")}
            </p>
          </div>

          <div
            className="qg-lib-hero lg:col-span-5 rounded-3xl p-6 border flex flex-col justify-between"
            style={{ borderColor: 'var(--qg-border-strong)' }}
          >
            <div className="space-y-4">
              <span className="text-xs font-medium" style={{ color: 'var(--qg-gold)' }}>
                {strings.zakatDue}
              </span>
              <div className="qg-lib-zakat-amount font-mono-num text-4xl font-bold" style={{ color: zakatResult.isEligible ? 'var(--qg-glow)' : 'var(--qg-text-muted)' }}>
                {settings.language === 'bn' ? `৳${bnDigits(zakatResult.zakatDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}` : `$${zakatResult.zakatDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              </div>
              <p className="text-xs" style={{ color: zakatResult.isEligible ? 'var(--qg-glow)' : 'var(--qg-text-muted)' }}>
                {zakatResult.isEligible
                  ? settings.language === 'bn' ? 'নিসাব পূর্ণ হয়েছে, যাকাত ফরজ (২.৫%)।' : T("Your net wealth meets or exceeds Nisab. Zakat is obligatory (2.5%).")
                  : settings.language === 'bn' ? 'নিসাবের নিচে আছে, এখন যাকাত ফরজ নয়।' : T("Below Nisab threshold. Zakat is not currently obligatory.")}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t space-y-2 text-xs font-mono-num" style={{ borderColor: 'var(--qg-border)' }}>
              <div className="flex justify-between">
                <span style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'মোট সম্পদ' : T("Total Assets")}</span>
                <span style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? `৳${bnDigits(zakatResult.totalAssets.toLocaleString('en-IN'))}` : `$${zakatResult.totalAssets.toLocaleString()}`}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'দেনা বাদ' : T("Debts Deducted")}</span>
                <span style={{ color: 'var(--qg-text)' }}>-{settings.language === 'bn' ? `৳${bnDigits(zakatResult.deductibleDebts.toLocaleString('en-IN'))}` : `$${zakatResult.deductibleDebts.toLocaleString()}`}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'নিট সম্পদ' : T("Net Wealth")}</span>
                <span style={{ color: 'var(--qg-gold)' }}>{settings.language === 'bn' ? `৳${bnDigits(zakatResult.netZakatableWealth.toLocaleString('en-IN'))}` : `$${zakatResult.netZakatableWealth.toLocaleString()}`}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--qg-text-muted)' }}>{strings.nisabThreshold}</span>
                <span style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? `৳${bnDigits(zakatResult.nisabThreshold.toLocaleString('en-IN'))}` : `$${zakatResult.nisabThreshold.toLocaleString()}`}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
