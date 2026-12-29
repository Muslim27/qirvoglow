import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T } from '../lib/ui';
import { BookMarked, BookOpen, Bookmark, Calculator, Check, Copy, Heart, Moon, Pause, Play, Search, Shield, Sun, Volume2 } from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { DUAS } from '../data/duas';
import { AllDuas } from './AllDuas';
import { RamadanView } from './RamadanView';
import { ZakatView } from './ZakatView';
import { DUA_CATEGORY_LABELS, duaTitle, duaTranslation, duaUi } from '../data/duaI18n';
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
import { playBeadTuk, triggerHaptic } from '../lib/sound';
import { playDua, playingDuaId, stopDua, useDuaPlayer } from '../lib/duaPlayer';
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
  const { id: speakingDua, word: speakWord } = useDuaPlayer();
  const [adhkarTab, setAdhkarTab] = useState<'morning' | 'evening'>(() => (DUAS.find((d) => d.id === playingDuaId())?.category === 'evening' ? 'evening' : 'morning'));
  const [hadithCollection, setHadithCollection] = useState<string>('all');
  const [hadithSearch, setHadithSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // v55 adhkar scroll: render cards in small chunks grown by a sentinel
  // far below the fold; all cards + word spans at once blanked tiles.
  const [visibleCards, setVisibleCards] = useState(12); // v56: pre-render more during splash warm-up, first scroll smooth
  const cardSentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { setVisibleCards(6); }, [subView, adhkarTab, hadithCollection, hadithSearch]);
  useEffect(() => {
    const el = cardSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { const grow=()=>setVisibleCards((v)=>v+6); if('requestIdleCallback' in window) (window as any).requestIdleCallback(grow,{timeout:400}); else setTimeout(grow,120); }
    }, { root: document.getElementById('qg-scroll'), rootMargin: '2400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [subView, adhkarTab, hadithCollection, hadithSearch, visibleCards]);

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


  const toggleDuaAudio = (dua: DuaItem) => {
    if (speakingDua === dua.id) { stopDua(); return; }
    const done0 = progress.adhkarCompletedCounts[dua.id] || 0;
    let repeats = dua.count - done0;
    if (repeats <= 0) { onIncrementAdhkarCount(dua.id, dua.count); repeats = dua.count; }
    playDua(dua, repeats, (settings as any).ttsVoice === 'female', () => onIncrementAdhkarCount(dua.id, dua.count));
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

      {/* ================= ALL DUAS ================= */}
      {subView === 'hisnul' && (
        <AllDuas language={settings.language} favorites={progress.favoriteDuas} onToggleFavorite={onToggleFavoriteDua} />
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
      {subView === 'calendar' && <RamadanView settings={settings} progress={progress} onToggleFastedDay={onToggleFastedDay} />}

      {/* ================= ZAKAT CALCULATOR ================= */}
      {subView === 'zakat' && <ZakatView bn={settings.language === 'bn'} strings={strings} zakat={zakat} setZakat={setZakat} result={zakatResult} />}
    </div>
  );
};
