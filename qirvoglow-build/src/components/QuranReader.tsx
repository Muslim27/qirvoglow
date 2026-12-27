import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { T } from '../lib/ui';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  FileText,
  Moon,
  Pause,
  Play,
  Repeat,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { RECITERS, SURAHS, getAudioUrl, surahDisplayName, surahMeaning, surahNameArabicVocalized, revelationLabel, ayahCountLabel } from '../data/surahs';
import { bnDigits } from '../lib/islamicMath';
import { getInstantSurah, loadAyahTafsir, loadSurahData } from '../lib/quranApi';
import { getActiveWordIndex, getWordTajweedClass } from '../lib/islamicMath';
import { triggerHaptic } from '../lib/sound';
import { toggleThemePatch } from '../lib/themeToggle';
import { translitInScript } from '../lib/translitScript';
import type {
  AppSettings,
  AyahNote,
  Bookmark as BookmarkItem,
  QuranAyah,
  QuranWord,
  ReaderViewMode,
  RepeatMode,
} from '../types';
import { MANZIL_START_SURAH, MARKER_LABELS, SAJDAH_AYAHS, rukuEndingAt } from '../data/mushafMarkers';
import { QGAyahOrnament } from './Icons';
import { ShareAyahModal } from './ShareAyahModal';

interface QuranReaderProps {
  surahNumber: number;
  initialAyah?: number;
  settings: AppSettings;
  strings: TranslationStrings;
  bookmarks: BookmarkItem[];
  notes: AyahNote[];
  onBack: () => void;
  onSelectSurah: (surah: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleBookmark: (entry: Omit<BookmarkItem, 'createdAt'>) => void;
  onSaveNote: (surah: number, ayah: number, text: string) => void;
  onRecordReading: (read: { surah: number; ayah: number; page: number; surahName: string; surahArabic: string }) => void;
}

export const QuranReader: React.FC<QuranReaderProps> = ({
  surahNumber,
  initialAyah = 1,
  settings,
  strings,
  bookmarks,
  notes,
  onBack,
  onSelectSurah,
  onUpdateSettings,
  onToggleBookmark,
  onSaveNote,
  onRecordReading,
}) => {
  const surah = SURAHS.find((s) => s.number === surahNumber) || SURAHS[0];
  const reciter = RECITERS.find((r) => r.id === settings.reciterId) || RECITERS[0];

  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [source, setSource] = useState<'live' | 'cache' | 'offline'>('offline');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ReaderViewMode>('surah');

  // Word glow states (finger drag + audio playback)
  const [fingerGlowKey, setFingerGlowKey] = useState<string | null>(null);
  const [audioGlowAyah, setAudioGlowAyah] = useState<number | null>(null);
  const [audioGlowWordIdx, setAudioGlowWordIdx] = useState<number>(-1);
  const [selectedWord, setSelectedWord] = useState<{ ayah: number; word: QuranWord } | null>(null);

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const preload2Ref = useRef<HTMLAudioElement | null>(null);
  const preloadedIdxRef = useRef<number>(-1);
  const preloadedIdx2Ref = useRef<number>(-1);
  const [dockVisible, setDockVisible] = useState(true);
  const [dockMini, setDockMini] = useState(false);
  const lastScrollYRef = useRef(0);
  const dockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showDock = useCallback(() => {
    setDockVisible(true);
    if (dockTimerRef.current) clearTimeout(dockTimerRef.current);
    dockTimerRef.current = setTimeout(() => {}, 3000);
  }, []);
  useEffect(() => {
    showDock(); setDockMini(false); lastScrollYRef.current = document.getElementById('qg-scroll')?.scrollTop ?? window.scrollY;
    const onScroll = () => {
      lastScrollAtRef.current = Date.now();
      const y = document.getElementById('qg-scroll')?.scrollTop ?? window.scrollY;
      if (y > lastScrollYRef.current + 24 && y > 140) setDockMini(true);
      else if (y < lastScrollYRef.current - 60) setDockMini(false);
      lastScrollYRef.current = y;
      showDock();
    };
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => { document.removeEventListener('scroll', onScroll, true); if (dockTimerRef.current) clearTimeout(dockTimerRef.current); };
  }, [surahNumber, showDock]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showReciters, setShowReciters] = useState(false);
  const [currentAyahIdx, setCurrentAyahIdx] = useState(Math.max(0, initialAyah - 1));
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const repeatCountRef = useRef(0);

  // Auto-scroll following tilawat: page glides to the ayah being recited.
  const manualScrollPauseUntilRef = useRef(0);
  useEffect(() => {
    const onManual = () => { manualScrollPauseUntilRef.current = Date.now() + 5000; };
    window.addEventListener('touchmove', onManual, { passive: true });
    window.addEventListener('wheel', onManual, { passive: true });
    return () => { window.removeEventListener('touchmove', onManual); window.removeEventListener('wheel', onManual); };
  }, []);
  useEffect(() => {
    if (!isPlaying) return;
    const ayah = ayahs[currentAyahIdx];
    if (!ayah) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const doScroll = () => {
      const el = document.getElementById(`ayah-${ayah.number}`) || document.getElementById(`ayah-page-${ayah.number}`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Already comfortably on screen: don't jump, let reading flow.
      if (rect.top >= 140 && rect.bottom <= vh - 150) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    const wait = manualScrollPauseUntilRef.current - Date.now();
    if (wait > 0) timer = setTimeout(doScroll, wait + 100); else doScroll();
    return () => { if (timer) clearTimeout(timer); };
  }, [isPlaying, currentAyahIdx, ayahs, viewMode]);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Tafsir, Notes, Memorization, Share
  const [tafsirAyah, setTafsirAyah] = useState<{ number: number; text: string; loading: boolean } | null>(null);
  const [noteAyah, setNoteAyah] = useState<{ number: number; draft: string } | null>(null);
  const [shareAyah, setShareAyah] = useState<QuranAyah | null>(null);
  const [memorizeMode, setMemorizeMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  // v55 smooth2: render first ayahs/pages immediately, rest in idle chunks
  const [visibleAyahs, setVisibleAyahs] = useState(14);
  const [visiblePages, setVisiblePages] = useState(2);
  const lastScrollAtRef = useRef(0);
  const growSentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { setVisibleAyahs(Math.max(14, initialAyah + 10)); setVisiblePages(2); }, [surahNumber, initialAyah]);
  // Grow the DOM only as the reader approaches the end (sentinel 1600px
  // below the fold). Auto-growing to the whole surah (286 ayahs, thousands
  // of word spans) made low-end WebView blank tiles while scrolling.
  useEffect(() => {
    const el = growSentinelRef.current;
    if (!el || loading || ayahs.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      // Synchronous growth (see QuranHub): idle-delayed growth is what
      // left blank space under a fast fling inside a surah.
      setVisibleAyahs((v) => Math.min(ayahs.length, v + 32)); setVisiblePages((v) => v + 4);
    }, { root: document.getElementById('qg-scroll'), rootMargin: '6000px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [loading, ayahs, visibleAyahs, visiblePages]);
  useEffect(() => {
    if (currentAyahIdx + 8 > visibleAyahs) setVisibleAyahs(currentAyahIdx + 20);
  }, [currentAyahIdx, visibleAyahs]);

  // Load surah data
  // Layout effect: a surah we already hold is painted on the very first frame.
  useLayoutEffect(() => {
    let active = true;
    setAyahs([]);
    setIsPlaying(false);
    [audioRef, preloadRef, preload2Ref].forEach((r) => { try { r.current?.pause(); if (r.current) r.current.removeAttribute('src'); } catch {} });
    setLoading(true);
    setAudioError(null);
    setSelectedWord(null);
    setTafsirAyah(null);
    setRevealedKeys({});
    const instant = getInstantSurah(surahNumber, settings.language, settings.reciterId);
    if (instant) { setAyahs(instant.ayahs); setSource(instant.source); setLoading(false); }
    loadSurahData(surahNumber, settings.language, settings.reciterId, (live) => {
      if (!active || (document.getElementById('qg-scroll')?.scrollTop ?? window.scrollY) > 600) return;
      setAyahs(live.ayahs); setSource(live.source);
    }).then((res) => {
      if (!active) return;
      setAyahs(res.ayahs);
      setSource(res.source);
      setLoading(false);
      const targetIdx = Math.min(Math.max(0, initialAyah - 1), Math.max(0, res.ayahs.length - 1));
      setCurrentAyahIdx(targetIdx);
      if (targetIdx > 0) setTimeout(() => {
        document.querySelector(`[data-ayah-number="${res.ayahs[targetIdx]?.number}"]`)?.scrollIntoView({ block: 'center' });
      }, 350);
      if (res.ayahs[targetIdx]) {
        onRecordReading({
          surah: surah.number,
          ayah: res.ayahs[targetIdx].number,
          page: res.ayahs[targetIdx].pageNumber,
          surahName: surah.nameSimple,
          surahArabic: surah.nameArabic,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [surahNumber, settings.language]);

  // Stop audio cleanly on surah change or unmount
  useEffect(() => {
    return () => {
      [audioRef, preloadRef, preload2Ref].forEach((r) => { try { r.current?.pause(); if (r.current) r.current.removeAttribute('src'); } catch {} });
    };
  }, [surahNumber]);

  const preloadAyah = useCallback((idx: number, rec = reciter) => {
    const ayah = ayahs[idx];
    if (!ayah) return;
    const url = getAudioUrl(rec, surahNumber, ayah.number);
    const spares = [
      { el: preloadRef.current, idxRef: preloadedIdxRef },
      { el: preload2Ref.current, idxRef: preloadedIdx2Ref },
    ].filter((x) => x.el);
    if (spares.some((x) => x.idxRef.current === idx && x.el!.src === url)) return;
    const target = spares.find((x) => x.idxRef.current < idx) || spares[0];
    if (!target) return;
    target.idxRef.current = idx;
    target.el!.preload = 'auto';
    target.el!.src = url;
    target.el!.load();
  }, [ayahs, reciter, surahNumber]);

  const playAyahAtIndex = useCallback(
    (idx: number, recOverride?: typeof reciter) => {
      const ayah = ayahs[idx];
      if (!ayah || !audioRef.current) return;
      const rec = recOverride || reciter;
      setAudioError(null);
      setCurrentAyahIdx(idx);
      showDock();
      const url = getAudioUrl(rec, surahNumber, ayah.number);
      const el = audioRef.current;
      const spareHit = [
        { el: preloadRef.current, idxRef: preloadedIdxRef, set: (v: HTMLAudioElement) => { preloadRef.current = v; } },
        { el: preload2Ref.current, idxRef: preloadedIdx2Ref, set: (v: HTMLAudioElement) => { preload2Ref.current = v; } },
      ].find((x) => x.el && x.idxRef.current === idx && x.el.src === url && x.el.readyState >= 2);
      // Gapless: if this ayah was preloaded in a spare element, swap elements instantly
      if (spareHit && spareHit.el) {
        const pre = spareHit.el;
        audioRef.current = pre;
        spareHit.set(el);
        spareHit.idxRef.current = -1;
        const swapped = audioRef.current;
        swapped.currentTime = 0;
        swapped.playbackRate = settings.playbackSpeed;
        setAudioGlowAyah(ayah.number);
        setAudioGlowWordIdx(0);
        swapped.play().then(() => {
          setIsPlaying(true);
          preloadAyah(idx + 1, rec);
          preloadAyah(idx + 2, rec);
          onRecordReading({ surah: surah.number, ayah: ayah.number, page: ayah.pageNumber, surahName: surah.nameSimple, surahArabic: surah.nameArabic });
        }).catch(() => { setIsPlaying(false); });
        return;
      }
      el.src = url;
      el.playbackRate = settings.playbackSpeed;
      setAudioGlowAyah(ayah.number);
      setAudioGlowWordIdx(0);
      el.play()
        .then(() => {
          setIsPlaying(true);
          if ('mediaSession' in navigator) {
            try {
              navigator.mediaSession.metadata = new MediaMetadata({
                title: `${surah.nameSimple} · Ayah ${ayah.number}`,
                artist: rec.name,
                album: 'QirvoGlow — Quran & Dua',
              });
            } catch { /* ignore */ }
          }
          preloadAyah(idx + 1, rec);
          preloadAyah(idx + 2, rec);
          onRecordReading({
            surah: surah.number,
            ayah: ayah.number,
            page: ayah.pageNumber,
            surahName: surah.nameSimple,
            surahArabic: surah.nameArabic,
          });
        })
        .catch(() => {
          setIsPlaying(false);
          setAudioError(settings.language === 'bn' ? 'অফলাইনে তিলাওয়াত শোনা যাচ্ছে না। একবার ইন্টারনেটে যুক্ত হোন।' : T("Audio stream unavailable offline. Connect once to stream recitation."));
        });
    },
    [ayahs, reciter, surahNumber, settings.playbackSpeed, surah, onRecordReading, preloadAyah, showDock]
  );

  // Sync audio playback speed live
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings.playbackSpeed]);

  const handleTogglePlay = () => {
    const el = audioRef.current;
    if (!el || ayahs.length === 0) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else if (el.src && el.paused && el.currentTime > 0 && el.currentTime < el.duration) {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      playAyahAtIndex(currentAyahIdx);
    }
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    const ayah = ayahs[currentAyahIdx];
    if (!el || !ayah || !settings.wordGlowEnabled) return;
    const wordTexts = ayah.words.map((w) => w.textUthmani);
    const idx = getActiveWordIndex(el.currentTime, el.duration || 1, wordTexts, ayah.segments);
    setAudioGlowAyah((prev) => (prev === ayah.number ? prev : ayah.number));
    setAudioGlowWordIdx((prev) => (prev === idx ? prev : idx));
  };

  const handleEnded = () => {
    if (repeatMode === 'loop') {
      playAyahAtIndex(currentAyahIdx);
      return;
    }
    if (repeatMode === '1x' && repeatCountRef.current < 1) {
      repeatCountRef.current += 1;
      playAyahAtIndex(currentAyahIdx);
      return;
    }
    if (repeatMode === '3x' && repeatCountRef.current < 2) {
      repeatCountRef.current += 1;
      playAyahAtIndex(currentAyahIdx);
      return;
    }
    repeatCountRef.current = 0;
    if (currentAyahIdx < ayahs.length - 1) {
      playAyahAtIndex(currentAyahIdx + 1);
    } else {
      setIsPlaying(false);
      setAudioGlowAyah(null);
      setAudioGlowWordIdx(-1);
    }
  };

  const openTafsir = async (ayahNumber: number) => {
    setTafsirAyah({ number: ayahNumber, text: '', loading: true });
    const text = await loadAyahTafsir(surahNumber, ayahNumber, settings.language);
    setTafsirAyah({ number: ayahNumber, text, loading: false });
  };

  const handlePointerSlide = (e: React.PointerEvent) => {
    if (!settings.wordGlowEnabled) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const key = target?.dataset?.wordKey;
    if (key) setFingerGlowKey(key);
  };

  const pagesGrouped = useMemo(() => {
    const map = new Map<number, QuranAyah[]>();
    ayahs.forEach((a) => {
      const list = map.get(a.pageNumber) || [];
      list.push(a);
      map.set(a.pageNumber, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [ayahs]);

  const showBismillah = surahNumber !== 9 && surahNumber !== 1; // Fatihah ayah 1 is Bismillah itself

  const juzLabel = settings.language === 'bn' ? `পারা ${bnDigits(surah.startJuz)}` : T("Juz {0}", surah.startJuz);
  const surahNumberLabel = settings.language === 'bn' ? bnDigits(surah.number) : String(surah.number);

  // Mushaf markers (Sheikh 2026-12-22): sajdah ۩ + label at the end of
  // each sajdah ayah (Al-Alaq 96:19 was showing nothing), manzil at its
  // starting surah, ruku ع at each ruku end. Labeled chips, solid colours
  // readable in every app/page theme; Arabic text itself untouched.
  const markerNum = (n: number) => (settings.language === 'bn' ? bnDigits(n) : String(n));
  const manzilNumber = MANZIL_START_SURAH[surahNumber];
  const renderSajdahChip = (ayah: QuranAyah) =>
    SAJDAH_AYAHS.has(ayah.verseKey) ? (
      <span className="qg-marker-chip qg-marker-sajdah" dir="auto">
        <span className="qg-marker-sign" aria-hidden="true">۩</span>
        {MARKER_LABELS.sajdah[settings.language]}
      </span>
    ) : null;
  const renderRukuChip = (ayah: QuranAyah) => {
    const ruku = rukuEndingAt(surahNumber, ayah.number, surah.ayahCount);
    return ruku ? (
      <span className="qg-marker-chip qg-marker-ruku" dir="auto">
        <span className="qg-marker-sign" aria-hidden="true">ع</span>
        {`${MARKER_LABELS.ruku[settings.language]} ${markerNum(ruku)}`}
      </span>
    ) : null;
  };
  const renderManzilChip = () =>
    manzilNumber ? (
      <span className="qg-marker-chip qg-marker-manzil" dir="auto">
        {`❖ ${MARKER_LABELS.manzil[settings.language]} ${markerNum(manzilNumber)}`}
      </span>
    ) : null;

  // Premium printed-mushaf surah header: Arabic name with zer-zabar, name +
  // meaning in the selected language, ayah count and Makki/Madani chips.
  // Bismillah appears exactly once, inside this block (Fatihah: ayah 1 itself,
  // rendered separately below; Tawbah: none).
  const renderSurahHeader = (withBismillah: boolean) => (
    <div className="qg-surah-header qg-calligraphy-header">
      {/* Calligraphy header (Sheikh's order): no picture/teal band — surah
          name + Bismillah framed by gold calligraphic filigree scrollwork. */}
      <svg className="qg-calligraphy-art" viewBox="0 0 640 400" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="qgGoldFiligree" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e8c97a" />
            <stop offset="55%" stopColor="#b48c34" />
            <stop offset="100%" stopColor="#8a6414" />
          </linearGradient>
          <g id="qgFiligreeCorner" fill="none" stroke="url(#qgGoldFiligree)" strokeLinecap="round">
            <path d="M14,120 C14,60 34,34 84,22 C130,11 168,20 196,14" strokeWidth="2.4" />
            <path d="M26,120 C26,72 44,50 88,40 C124,32 152,38 176,32" strokeWidth="1.2" opacity="0.75" />
            <path d="M30,96 C52,70 92,66 104,88 C114,106 96,124 80,114 C66,105 72,86 88,88" strokeWidth="2" />
            <path d="M120,30 C140,14 168,16 178,32 C186,45 172,58 160,50 C150,43 156,30 167,33" strokeWidth="1.8" />
            <path d="M52,52 C66,40 84,42 90,54 C95,64 84,74 75,67" strokeWidth="1.5" opacity="0.85" />
            <circle cx="205" cy="14" r="3.2" fill="#b48c34" stroke="none" />
            <circle cx="14" cy="132" r="3.2" fill="#b48c34" stroke="none" />
            <path d="M104,88 l7,-10 l7,10 l-7,10 Z" fill="#d9b96a" stroke="none" opacity="0.9" />
          </g>
        </defs>
        <use href="#qgFiligreeCorner" />
        <use href="#qgFiligreeCorner" transform="translate(640,0) scale(-1,1)" />
        <use href="#qgFiligreeCorner" transform="translate(0,400) scale(1,-1)" />
        <use href="#qgFiligreeCorner" transform="translate(640,400) scale(-1,-1)" />
        {/* centre-top crescent + diamond ornament */}
        <g fill="#b48c34">
          <path d="M328,20 A13,13 0 1,0 328,46 A10.5,10.5 0 1,1 328,20 Z" />
          <path d="M320,58 l6,9 l-6,9 l-6,-9 Z" opacity="0.9" />
          <circle cx="292" cy="33" r="2.6" /><circle cx="348" cy="33" r="2.6" />
        </g>
        <g fill="none" stroke="#b48c34" strokeWidth="1.2" opacity="0.8">
          <path d="M216,33 C248,24 272,26 288,33" />
          <path d="M424,33 C392,24 368,26 352,33" />
        </g>
      </svg>
      <div className="qg-surah-number-badge">{surahNumberLabel}</div>
      <div className="qg-dome-content">
      <h1 className="font-quran-uthmani qg-surah-title qg-surah-header-arabic" dir="rtl">
        سُورَةُ {surahNameArabicVocalized(surah.number)}
      </h1>
      {withBismillah && showBismillah && (
        <div className="qg-bismillah-in-header" dir="rtl">
          <span className="qg-bismillah-rule" aria-hidden="true" />
          <span className="qg-bismillah-ornament" aria-hidden="true">❖</span>
          <div className="qg-bismillah-text font-quran-uthmani">بِسۡمِ اللَّهِ الرَّحۡمٰنِ الرَّحِيمِ</div>
          <span className="qg-bismillah-ornament" aria-hidden="true">❖</span>
          <span className="qg-bismillah-rule qg-rule-flip" aria-hidden="true" />
        </div>
      )}
      <p className="qg-surah-header-name">
        {`${surahDisplayName(surah.number, settings.language)} — ${surahMeaning(surah.number, settings.language)}`}
      </p>
      <div className="qg-surah-header-chips">
        <span className="qg-surah-chip">❖ {ayahCountLabel(surah.ayahCount, settings.language)}</span>
        <span className="qg-surah-chip">❖ {revelationLabel(surah.revelation, settings.language)}</span>
        <span className="qg-surah-chip">❖ {juzLabel}</span>
        {renderManzilChip()}
      </div>
      </div>
    </div>
  );

  const renderPageAyah = (ayah: QuranAyah) => (
    <React.Fragment key={ayah.verseKey}>
      {ayah.words.map((word, wIdx) => {
        const wKey = `${ayah.number}:${wIdx}`;
        const isAudioActive = audioGlowAyah === ayah.number && audioGlowWordIdx === wIdx;
        const isFingerActive = fingerGlowKey === wKey;
        const isHidden = memorizeMode && !revealedKeys[wKey];
        const tjClass = settings.showTajweed ? getWordTajweedClass(word.textUthmani) : '';
        return (
          <span
            key={wKey}
            data-word-key={wKey}
            onClick={() => {
              if (isHidden) {
                setRevealedKeys((prev) => ({ ...prev, [wKey]: true }));
              } else {
                setSelectedWord({ ayah: ayah.number, word });
              }
            }}
            className={`qg-word ${tjClass} ${isHidden ? 'qg-word-hidden' : ''} ${
              settings.wordGlowEnabled && (isAudioActive || isFingerActive) ? 'qg-word-active' : ''
            }`}
          >
            {settings.script === 'indopak' && word.textIndopak ? word.textIndopak : word.textUthmani}
          </span>
        );
      })}
      <span id={`ayah-page-${ayah.number}`} className="inline-flex align-middle mx-1.5">
        <QGAyahOrnament number={ayah.number} className="w-8 h-8" />
      </span>
      {renderSajdahChip(ayah)}
      {renderRukuChip(ayah)}
    </React.Fragment>
  );

  return (
    <div className="pb-28 sm:pb-24" onPointerDown={showDock} data-reader-theme={settings.readerTheme || 'white'}>
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => { if (e.currentTarget === audioRef.current) handleTimeUpdate(); }}
        onEnded={(e) => { if (e.currentTarget === audioRef.current) handleEnded(); }}
        onError={() => {
          setIsPlaying(false);
          setAudioError(settings.language === 'bn' ? 'তিলাওয়াত লোড হয়নি। অন্য কারী বেছে নিন বা আবার ইন্টারনেটে যুক্ত হোন।' : T("Could not load recitation stream. Try another reciter or reconnect."));
        }}
        preload="auto"
      />
      <audio
        ref={preload2Ref}
        onTimeUpdate={(e) => { if (e.currentTarget === audioRef.current) handleTimeUpdate(); }}
        onEnded={(e) => { if (e.currentTarget === audioRef.current) handleEnded(); }}
        preload="auto"
      />
      <audio
        ref={preloadRef}
        onTimeUpdate={(e) => { if (e.currentTarget === audioRef.current) handleTimeUpdate(); }}
        onEnded={(e) => { if (e.currentTarget === audioRef.current) handleEnded(); }}
        preload="auto"
      />

      {/* Top Reader Controls: banner scrolls away, this slim bar sticks at the
          very top with a solid background so ayah cards never slide above it. */}
      <div
        className="qg-reader-controls relative z-30 -mx-1.5 sm:-mx-6 px-3 sm:px-6 py-2.5 border-b"
        style={{ backgroundColor: 'var(--qg-bg)', borderColor: 'var(--qg-border)', boxShadow: '0 6px 18px rgba(60,45,10,0.10)' }}
      >
        <div className="max-w-4xl mx-auto flex flex-col gap-2">
          <div className="flex items-center gap-2 min-w-0 w-full">
            <button
              type="button"
              onClick={onBack}
              aria-label={settings.language === 'bn' ? 'সূরার তালিকায় ফিরুন' : T("Back to surah list")}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center border hover:opacity-80 cursor-pointer shrink-0"
              style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-semibold truncate" style={{ color: 'var(--qg-text)' }}>
                  {settings.language === 'bn' ? bnDigits(surah.number) : surah.number}. {surahDisplayName(surah.number, settings.language)}
                </h2>
                <span className="font-quran-uthmani text-lg leading-none hidden sm:inline" style={{ color: 'var(--qg-gold)' }}>
                  {surah.nameArabic}
                </span>
              </div>
              <p className="text-[11px] truncate" style={{ color: 'var(--qg-text-muted)' }}>
                {`${surahMeaning(surah.number, settings.language)} · ${ayahCountLabel(surah.ayahCount, settings.language)}`} · {source === 'offline' ? (settings.language === 'bn' ? 'অফলাইন প্যাক' : T("Offline Pack")) : source === 'cache' ? ({ en:'Cached', bn:'সংরক্ষিত', ru:'Сохранено', es:'Guardado', ur:'محفوظ', hi:'सहेजा गया', id:'Tersimpan', tr:'Kaydedildi', fr:'Enregistré', ms:'Disimpan', ar:'محفوظ' }[settings.language] || 'Cached') : (settings.language === 'bn' ? 'লাইভ সিঙ্ক' : T("Live Sync"))}
              </p>
            </div>
            <button
              type="button"
              aria-label={settings.language === 'bn' ? 'আলো / অন্ধকার থিম বদলান' : T("Toggle light or dark theme")}
              onClick={() => onUpdateSettings(toggleThemePatch(settings))}
              className="ml-auto min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center border cursor-pointer shrink-0"
              style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-gold)', backgroundColor: 'var(--qg-bg-elevated)' }}
            >
              {(settings.theme === 'light' || settings.theme === 'daylight') ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'surah' ? 'page' : 'surah'))}
              className={`qg-rpill ${viewMode === 'page' ? 'qg-rpill-on-gold' : ''}`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {viewMode === 'page' ? strings.pageView : strings.surahView}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ wordGlowEnabled: !settings.wordGlowEnabled })}
              aria-pressed={settings.wordGlowEnabled}
              className={`qg-rpill ${settings.wordGlowEnabled ? 'qg-rpill-on' : ''}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {strings.glowFollow}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showTajweed: !settings.showTajweed })}
              aria-pressed={settings.showTajweed}
              className={`qg-rpill ${settings.showTajweed ? 'qg-rpill-on-gold' : ''}`}
            >
              {strings.tajweed}
            </button>

            <button
              type="button"
              onClick={() => {
                setMemorizeMode((m) => !m);
                setRevealedKeys({});
              }}
              aria-pressed={memorizeMode}
              className={`qg-rpill ${memorizeMode ? 'qg-rpill-on-gold' : ''}`}
            >
              {memorizeMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {strings.memorize}
            </button>
          </div>
        </div>
      </div>

      {/* Main Mushaf Canvas */}
      <div className="max-w-4xl mx-auto mt-5 space-y-5">
        {/* Ornate Surah Banner */}
        <div
          className="rounded-3xl px-2.5 py-5 sm:p-8 text-center border qg-mushaf-surface qg-mushaf-page relative overflow-hidden"
          style={{ borderColor: 'var(--qg-mushaf-frame)' }}
        >
          {viewMode !== 'page' && renderSurahHeader(true)}

          {/* Secondary Quick Toolbar (Translation / Transliteration / Font size) */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onUpdateSettings({ showTranslation: !settings.showTranslation })}
              className={`qg-rpill ${settings.showTranslation ? 'qg-rpill-on-gold' : ''}`}
            >
              {strings.translation}
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showTransliteration: !settings.showTransliteration })}
              className={`qg-rpill ${settings.showTransliteration ? 'qg-rpill-on-gold' : ''}`}
            >
              {strings.transliteration}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ script: settings.script === 'uthmani' ? 'indopak' : 'uthmani' })
              }
              className="qg-rpill qg-rpill-on"
            >
              {settings.script === 'uthmani' ? ({ en:'Uthmani', bn:'উসমানি', ru:'Усмани', es:'Uthmani', ur:'عثمانی', hi:'उस्मानी', id:'Uthmani', tr:'Osmani', fr:'Uthmani', ms:'Uthmani', ar:'عثماني' }[settings.language] || 'Uthmani') : ({ en:'IndoPak', bn:'ইন্দোপাক', ru:'Индопак', es:'IndoPak', ur:'انڈوپاک', hi:'इंडोपाक', id:'IndoPak', tr:'IndoPak', fr:'IndoPak', ms:'IndoPak', ar:'هندي باكستاني' }[settings.language] || 'IndoPak')}
            </button>
            <div className="qgx-fontsize">
              <span className="qgx-fontsize-title">{settings.language === 'bn' ? 'আরবি লেখা ছোট-বড় করুন' : T("Arabic text size")}</span>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'আরবি ফন্ট ছোট করুন' : T("Decrease Arabic font size")}
                onClick={() =>
                  onUpdateSettings({ arabicFontSize: Math.max(22, settings.arabicFontSize - 2) })
                }
                className="qg-rpill qg-rpill-sq"
              >
                A-
              </button>
              <span className="qg-fontsize-disc">{settings.arabicFontSize}</span>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'আরবি ফন্ট বড় করুন' : T("Increase Arabic font size")}
                onClick={() =>
                  onUpdateSettings({ arabicFontSize: Math.min(46, settings.arabicFontSize + 2) })
                }
                className="qg-rpill qg-rpill-sq"
              >
                A+
              </button>
            </div>
          </div>
        </div>

        {/* Tajweed legend when active */}
        {settings.showTajweed && (
          <div
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs py-2.5 px-4 rounded-2xl border"
            style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
          >
            <span className="tj-ghunnah font-medium">● {settings.language === 'bn' ? 'গুন্নাহ' : T("Ghunnah")}</span>
            <span className="tj-madd font-medium">● {settings.language === 'bn' ? 'মাদ্দ' : T("Madd")}</span>
            <span className="tj-qalqalah font-medium">● {settings.language === 'bn' ? 'কলকলা' : T("Qalqalah")}</span>
            <span className="tj-ikhfa font-medium">● {settings.language === 'bn' ? 'তানভীন / ইখফা' : T("Tanween / Ikhfa")}</span>
            <span className="tj-lam font-medium">● {settings.language === 'bn' ? 'লাফজুল জালালা' : T("Lafz al-Jalalah")}</span>
          </div>
        )}

        {/* Source hint for offline fallback */}
        {source === 'offline' && !loading && (
          <p className="text-xs text-center px-4" style={{ color: 'var(--qg-text-subtle)' }}>
            {strings.offlineFallbackNotice}
          </p>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl p-6 border animate-pulse space-y-4"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
              >
                <div className="h-7 rounded-lg w-3/4 ml-auto" style={{ backgroundColor: 'var(--qg-surface)' }} />
                <div className="h-4 rounded-lg w-full" style={{ backgroundColor: 'var(--qg-surface)' }} />
                <div className="h-4 rounded-lg w-2/3" style={{ backgroundColor: 'var(--qg-surface)' }} />
              </div>
            ))}
          </div>
        )}

        {/* Ayahs Empty Fallback */}
        {!loading && ayahs.length === 0 && (
          <div
            className="rounded-3xl p-8 text-center border space-y-3"
            style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
          >
            <p className="text-base font-medium" style={{ color: 'var(--qg-text)' }}>
              {settings.language === 'bn' ? `${surahDisplayName(surah.number, settings.language)} সংরক্ষণের জন্য একবার ইন্টারনেটে যুক্ত হতে হবে।` : T("{0} requires one online sync to cache locally.", surahDisplayName(surah.number, settings.language))}
            </p>
            <p className="text-sm" style={{ color: 'var(--qg-text-muted)' }}>
              {settings.language === 'bn' ? 'আল-ফাতিহা, আল-আসর, আল-কাওসার, আল-ইখলাস, আল-ফালাক ও আন-নাস অফলাইনেই পড়া যাবে।' : T("Core surahs Al-Fatihah, Al-Asr, Al-Kawthar, Al-Ikhlas, Al-Falaq, and An-Nas are available offline immediately.")}
            </p>
            <button
              type="button"
              onClick={() => onSelectSurah(1)}
              className="mt-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--qg-gold)', color: '#041410' }}
            >
              {settings.language === 'bn' ? 'আল-ফাতিহা খুলুন' : T("Open Al-Fatihah")}
            </button>
          </div>
        )}

        {/* Memorize (hifz) controls — both views */}
        {memorizeMode && !loading && ayahs.length > 0 && (
          <div className="qg-memo-bar">
            <span className="qg-memo-hint"><EyeOff className="w-4 h-4" /> {strings.memorize}</span>
            <span className="qgx-memo-tip">{settings.language === 'bn' ? 'ঢাকা শব্দে টিপ দিলে দেখা যাবে' : T("Tap a hidden word to reveal it")}</span>
            <button type="button" onClick={() => setRevealedKeys({})} className="qg-memo-btn">{strings.hideWords}</button>
            <button type="button" onClick={() => { const all: Record<string, boolean> = {}; ayahs.forEach((a) => a.words.forEach((_, idx) => (all[`${a.number}:${idx}`] = true))); setRevealedKeys(all); }} className="qg-memo-btn qg-memo-btn-gold">{strings.revealAll}</button>
          </div>
        )}

        {/* Mushaf PAGE VIEW */}
        {!loading && ayahs.length > 0 && viewMode === 'page' && (
          <div className="space-y-6">
            {pagesGrouped.slice(0, visiblePages).map(([pageNum, pageAyahs], pageIdx) => (
              <div
                key={pageNum}
                className="rounded-3xl px-3 py-5 sm:p-10 border qg-mushaf-surface qg-mushaf-page qg-cv-page"
                style={{ borderColor: 'var(--qg-mushaf-frame)' }}
                onPointerMove={handlePointerSlide}
                onPointerLeave={() => setFingerGlowKey(null)}
              >
                <div
                  className="text-center text-xs pb-4 mb-6 border-b font-mono-num"
                  style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-gold)' }}
                >
                  <span className="qg-page-header">❖&nbsp; {settings.language === 'bn' ? `পৃষ্ঠা ${bnDigits(pageNum)} · পারা ${bnDigits(pageAyahs[0]?.juzNumber || '')}` : T("Page {0} · Juz {1}", pageNum, pageAyahs[0]?.juzNumber)} &nbsp;❖</span>
                </div>
                {pageIdx === 0 && pageAyahs[0]?.number === 1 && (
                  <div className="qg-first-page-header">{renderSurahHeader(true)}</div>
                )}
                {pageIdx === 0 && surahNumber === 1 && pageAyahs[0]?.number === 1 && (
                  <div dir="rtl" className="qg-bismillah-line qg-fatihah-bismillah">
                    <span className="qg-bismillah-rule" aria-hidden="true" />
                    <span className="qg-bismillah-ornament" aria-hidden="true">❖</span>
                    <div
                      className={`qg-bismillah-calligraphy text-center ${
                        settings.script === 'indopak' ? 'font-quran-indopak' : 'font-quran-uthmani'
                      }`}
                      style={{ fontSize: `${Math.min(settings.arabicFontSize, 30)}px`, color: 'var(--qg-text)' }}
                    >
                      {renderPageAyah(pageAyahs[0])}
                    </div>
                    <span className="qg-bismillah-ornament" aria-hidden="true">❖</span>
                    <span className="qg-bismillah-rule qg-rule-flip" aria-hidden="true" />
                  </div>
                )}
                <div
                  dir="rtl"
                  className={`text-justify sm:text-center ${
                    settings.script === 'indopak' ? 'font-quran-indopak' : 'font-quran-uthmani'
                  }`}
                  style={{ fontSize: `${Math.round(settings.arabicFontSize * 1.07)}px`, color: 'var(--qg-text)' }}
                >
                  {(pageIdx === 0 && surahNumber === 1 && pageAyahs[0]?.number === 1
                    ? pageAyahs.slice(1)
                    : pageAyahs
                  ).map((ayah) => renderPageAyah(ayah))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SURAH AYAH-BY-AYAH VIEW */}
        {!loading && ayahs.length > 0 && viewMode === 'surah' && (
          <div className="space-y-4">

            {ayahs.slice(0, visibleAyahs).map((ayah, idx) => {
              const isBookmarked = bookmarks.some((b) => b.id === ayah.verseKey);
              const existingNote = notes.find((n) => n.id === ayah.verseKey);
              const isCurrentPlaying = isPlaying && currentAyahIdx === idx;

              return (
                <article
                  key={ayah.verseKey}
                  id={`ayah-${ayah.number}`}
                  className="rounded-3xl px-3 py-5 sm:p-7 border qg-mushaf-surface qg-cv"
                  style={{
                    borderColor: isCurrentPlaying ? 'var(--qg-glow)' : 'var(--qg-border)',
                    boxShadow: isCurrentPlaying ? '0 0 24px rgba(94, 242, 165, 0.12)' : 'none',
                  }}
                >
                  {/* Ayah header bar */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--qg-border)' }}>
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <QGAyahOrnament number={ayah.number} />
                      <span className="font-mono-num text-xs" style={{ color: 'var(--qg-text-muted)' }}>
                        {ayah.verseKey}
                      </span>
                      {ayah.number === 1 && renderManzilChip()}
                      {renderRukuChip(ayah)}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াত শুনুন ${bnDigits(ayah.number)}` : T("Play ayah {0}", ayah.number)}
                        onClick={() => {
                          if (isCurrentPlaying) {
                            audioRef.current?.pause();
                            setIsPlaying(false);
                          } else {
                            playAyahAtIndex(idx);
                          }
                        }}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
                        style={{ color: isCurrentPlaying ? 'var(--qg-glow)' : 'var(--qg-text-muted)' }}
                      >
                        {isCurrentPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াতের তাফসীর ${bnDigits(ayah.number)}` : T("Tafsir for ayah {0}", ayah.number)}
                        onClick={() => openTafsir(ayah.number)}
                        className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium flex items-center gap-1 hover:bg-white/5 cursor-pointer"
                        style={{ color: 'var(--qg-text-muted)' }}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{strings.tafsir}</span>
                      </button>

                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াত বুকমার্ক করুন ${bnDigits(ayah.number)}` : T("Bookmark ayah {0}", ayah.number)}
                        onClick={() => {
                          triggerHaptic(18);
                          onToggleBookmark({
                            id: ayah.verseKey,
                            surah: surah.number,
                            ayah: ayah.number,
                            surahName: surah.nameSimple,
                            arabicSnippet: ayah.textUthmani.slice(0, 70),
                            translationSnippet: ayah.translation.slice(0, 100),
                          });
                        }}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
                        style={{ color: isBookmarked ? 'var(--qg-gold)' : 'var(--qg-text-muted)' }}
                      >
                        <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                      </button>

                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াতের নোট ${bnDigits(ayah.number)}` : T("Note for ayah {0}", ayah.number)}
                        onClick={() => setNoteAyah({ number: ayah.number, draft: existingNote?.text || '' })}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
                        style={{ color: existingNote ? 'var(--qg-glow)' : 'var(--qg-text-muted)' }}
                      >
                        <FileText className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াত কপি করুন ${bnDigits(ayah.number)}` : T("Copy ayah {0}", ayah.number)}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(`${ayah.textUthmani}\n${ayah.translation} (${ayah.verseKey})`);
                            setCopiedKey(ayah.verseKey);
                            window.setTimeout(() => setCopiedKey(null), 1500);
                          } catch { /* ignore */ }
                        }}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
                        style={{ color: 'var(--qg-text-muted)' }}
                      >
                        {copiedKey === ayah.verseKey ? <Check className="w-4 h-4" style={{ color: 'var(--qg-glow)' }} /> : <Copy className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        aria-label={settings.language === 'bn' ? `আয়াত শেয়ার করুন ${bnDigits(ayah.number)}` : T("Share ayah {0} as image card", ayah.number)}
                        onClick={() => setShareAyah(ayah)}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
                        style={{ color: 'var(--qg-text-muted)' }}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Glowing Word-by-Word Arabic Line */}
                  <div
                    dir="rtl"
                    onPointerMove={handlePointerSlide}
                    onPointerLeave={() => setFingerGlowKey(null)}
                    className={`mt-5 text-right ${
                      settings.script === 'indopak' ? 'font-quran-indopak' : 'font-quran-uthmani'
                    }`}
                    style={{ fontSize: `${Math.round(settings.arabicFontSize * 1.07)}px`, color: 'var(--qg-text)' }}
                  >
                    {ayah.words.length > 0
                      ? ayah.words.map((word, wIdx) => {
                          const wKey = `${ayah.number}:${wIdx}`;
                          const isAudioActive = audioGlowAyah === ayah.number && audioGlowWordIdx === wIdx;
                          const isFingerActive = fingerGlowKey === wKey;
                          const isHidden = memorizeMode && !revealedKeys[wKey];
                          const tjClass = settings.showTajweed ? getWordTajweedClass(word.textUthmani) : '';
                          return (
                            <span
                              key={wKey}
                              data-word-key={wKey}
                              onClick={() => {
                                if (isHidden) {
                                  triggerHaptic(10);
                                  setRevealedKeys((p) => ({ ...p, [wKey]: true }));
                                } else {
                                  setSelectedWord({ ayah: ayah.number, word });
                                }
                              }}
                              className={`qg-word ${tjClass} ${isHidden ? 'qg-word-hidden' : ''} ${
                                settings.wordGlowEnabled && (isAudioActive || isFingerActive)
                                  ? 'qg-word-active'
                                  : ''
                              }`}
                            >
                              {settings.script === 'indopak' && word.textIndopak ? word.textIndopak : word.textUthmani}
                            </span>
                          );
                        })
                      : (
                        <span
                          className={`qg-word ${memorizeMode && !revealedKeys[`${ayah.number}:all`] ? 'qg-word-hidden' : ''}`}
                          onClick={() => memorizeMode && setRevealedKeys((p) => ({ ...p, [`${ayah.number}:all`]: true }))}
                        >{ayah.textUthmani}</span>
                      )}
                    {renderSajdahChip(ayah)}
                  </div>

                  {/* Transliteration */}
                  {settings.showTransliteration && ayah.transliteration && (
                    <p className={`mt-4 text-sm italic leading-relaxed ${memorizeMode && !ayah.words.every((_, i) => revealedKeys[`${ayah.number}:${i}`]) ? 'qg-memo-blur' : ''}`} style={{ color: 'var(--qg-gold)' }}>
                      {translitInScript(ayah.transliteration, settings.language)}
                    </p>
                  )}

                  {/* Translation */}
                  {settings.showTranslation && ayah.translation && (
                    <p
                      className={`mt-4 text-[15px] leading-relaxed ${
                        settings.language === 'bn' ? 'font-bengali' : ''
                      } ${memorizeMode && !ayah.words.every((_, i) => revealedKeys[`${ayah.number}:${i}`]) ? 'qg-memo-blur' : ''}`}
                      style={{ color: 'var(--qg-text-muted)' }}
                    >
                      {ayah.translation}
                    </p>
                  )}

                  {/* Personal note indicator */}
                  {existingNote && (
                    <div
                      className="mt-4 p-3 rounded-xl border text-xs leading-relaxed"
                      style={{
                        backgroundColor: 'var(--qg-gold-soft)',
                        borderColor: 'var(--qg-border)',
                        color: 'var(--qg-text)',
                      }}
                    >
                      <span className="font-semibold" style={{ color: 'var(--qg-gold)' }}>
                        {strings.addNote}:{' '}
                      </span>
                      {existingNote.text}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {!loading && ayahs.length > 0 && (visibleAyahs < ayahs.length || visiblePages < new Set(ayahs.map((a) => a.pageNumber)).size) && (
          <div ref={growSentinelRef} aria-hidden="true" style={{ height: 1 }} />
        )}

        {/* Previous / Next Surah Navigation — solid premium cards so the
            labels stay readable in every app theme + reader page theme. */}
        <div className="flex items-stretch justify-between pt-4 gap-3">
          <button
            type="button"
            disabled={surahNumber <= 1}
            onClick={() => onSelectSurah(surahNumber - 1)}
            className="qg-surah-nav qg-surah-nav-prev"
          >
            <ChevronLeft className="qg-nav-chev" />
            <span className="qg-surah-nav-text">
              <span className="qg-surah-nav-label">{({ bn: 'আগের সূরা', ru: 'Предыдущая сура', es: 'Sura anterior', ur: 'پچھلی سورت', hi: 'पिछली सूरह', id: 'Surah sebelumnya', tr: 'Önceki sure', fr: 'Sourate précédente', ms: 'Surah sebelumnya', ar: 'السورة السابقة' } as Record<string, string>)[settings.language] || 'Previous Surah'}</span>
              <span className="qg-surah-nav-name">{surahNumber > 1 ? surahDisplayName(surahNumber - 1, settings.language) : settings.language === 'bn' ? 'শুরু' : T("Start")}</span>
            </span>
          </button>
          <button
            type="button"
            disabled={surahNumber >= 114}
            onClick={() => onSelectSurah(surahNumber + 1)}
            className="qg-surah-nav qg-surah-nav-next"
          >
            <span className="qg-surah-nav-text">
              <span className="qg-surah-nav-label">{({ bn: 'পরের সূরা', ru: 'Следующая сура', es: 'Siguiente sura', ur: 'اگلی سورت', hi: 'अगली सूरह', id: 'Surah berikutnya', tr: 'Sonraki sure', fr: 'Sourate suivante', ms: 'Surah seterusnya', ar: 'السورة التالية' } as Record<string, string>)[settings.language] || 'Next Surah'}</span>
              <span className="qg-surah-nav-name">{surahNumber < 114 ? surahDisplayName(surahNumber + 1, settings.language) : settings.language === 'bn' ? 'শেষ' : T("End")}</span>
            </span>
            <ChevronRight className="qg-nav-chev" />
          </button>
        </div>
      </div>

      {/* Audio Recitation Floating Control Dock */}
      {ayahs.length > 0 && (
        <div
          className={dockMini ? "fixed bottom-[72px] right-3 z-30 rounded-full border pl-1.5 pr-2 py-1.5 backdrop-blur-xl shadow-2xl cursor-pointer" : "fixed bottom-[64px] lg:bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-2xl rounded-2xl border px-3.5 py-2.5 backdrop-blur-xl shadow-2xl"}
          onClick={dockMini ? () => setDockMini(false) : undefined}
          style={{
            backgroundColor: 'rgba(6, 26, 20, 0.94)',
            borderColor: 'var(--qg-border-strong)',
            transform: dockMini ? 'none' : 'translate(-50%, 0)',
            opacity: 1,
            transition: 'all .4s cubic-bezier(.16,1,.3,1)',
          }}
        >
          {audioError && (
            <p className="text-[11px] mb-1.5 text-center" style={{ color: 'var(--qg-gold)' }}>
              {audioError}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setShowReciters(true)} className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left" aria-label={settings.language === 'bn' ? 'কারী বেছে নিন' : T("Select reciter")}>
              <span className="relative w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-[#041410]" style={{ background: 'radial-gradient(circle at 35% 30%, #ebd091, #d8b268 55%, #9a742b)', boxShadow: isPlaying ? '0 0 16px rgba(94,242,165,0.55)' : '0 0 8px rgba(216,178,104,0.35)' }}>
                <img decoding="async" src={`/reciters/${reciter.id}.jpg`} alt={reciter.name} className="w-full h-full rounded-full object-cover" />
                {isPlaying && <span className="absolute inset-0 rounded-full animate-ping" style={{ boxShadow: '0 0 0 2px rgba(94,242,165,0.5)' }} />}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[#f1f5ee] truncate max-w-[90px] sm:max-w-[170px]">{settings.language === 'bn' ? reciter.bnName || reciter.name : T(reciter.name)}</span>
                <span className="flex items-end gap-[3px] h-3 mt-0.5" aria-hidden="true">
                  {[0,1,2,3,4].map((i) => (
                    <span key={i} className="w-[3px] rounded-full" style={{ height: 4, backgroundColor: 'var(--qg-glow)', animation: isPlaying ? `qgEq 0.9s ease-in-out ${i * 0.13}s infinite alternate` : 'none' }} />
                  ))}
                </span>
              </span>
            </button>

            <div className={dockMini ? "hidden" : "flex items-center gap-1"}>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'আগের আয়াত' : T("Previous ayah")}
                onClick={() => playAyahAtIndex(Math.max(0, currentAyahIdx - 1))}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#c7d9d1] hover:bg-white/10 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? (settings.language === 'bn' ? 'তিলাওয়াত বিরতি' : T("Pause recitation")) : (settings.language === 'bn' ? 'তিলাওয়াত শুনুন' : T("Play recitation"))}
                onClick={handleTogglePlay}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: isPlaying ? 'var(--qg-glow)' : 'var(--qg-gold)',
                  color: '#041410',
                  boxShadow: isPlaying ? '0 0 18px rgba(94, 242, 165, 0.45)' : 'none',
                }}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'পরের আয়াত' : T("Next ayah")}
                onClick={() => playAyahAtIndex(Math.min(ayahs.length - 1, currentAyahIdx + 1))}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#c7d9d1] hover:bg-white/10 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className={dockMini ? "hidden" : "flex items-center gap-1.5"}>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'পুনরাবৃত্তির ধরন বদলান' : T("Cycle repeat mode")}
                onClick={() => {
                  const order: RepeatMode[] = ['off', '1x', '3x', 'loop'];
                  const next = order[(order.indexOf(repeatMode) + 1) % order.length];
                  setRepeatMode(next);
                  repeatCountRef.current = 0;
                }}
                className="px-2 h-8 rounded-lg text-[11px] font-mono-num flex items-center gap-1 border cursor-pointer"
                style={{
                  borderColor: repeatMode !== 'off' ? 'var(--qg-glow)' : 'rgba(216,178,104,0.2)',
                  color: repeatMode !== 'off' ? 'var(--qg-glow)' : '#9eb8ac',
                }}
              >
                <Repeat className="w-3 h-3" />
                {repeatMode === 'off' ? '1' : repeatMode}
              </button>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'শোনার গতি বদলান' : T("Cycle playback speed")}
                onClick={() => {
                  const speeds = [0.75, 1, 1.25, 1.5];
                  const next = speeds[(speeds.indexOf(settings.playbackSpeed) + 1) % speeds.length];
                  onUpdateSettings({ playbackSpeed: next });
                }}
                className="px-2 h-8 rounded-lg text-[11px] font-mono-num border text-[#d8b268] border-[#d8b268]/30 cursor-pointer"
              >
                {settings.playbackSpeed}x
              </button>
            </div>
            {dockMini && (
              <button type="button" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={(e) => { e.stopPropagation(); handleTogglePlay(); }}
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                style={{ backgroundColor: isPlaying ? 'var(--qg-glow)' : 'var(--qg-gold)', color: '#041410' }}>
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
            )}
          </div>
        </div>
      )}


      {showReciters && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm" role="dialog" aria-label={settings.language === 'bn' ? 'কারী বেছে নিন' : T("Choose reciter")} onClick={() => setShowReciters(false)}>
          <div className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-3xl border p-4 qg-enter" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border-strong)' }} onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold mb-3" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'কারী বেছে নিন' : T("Choose Reciter")}</h3>
            <div className="space-y-2">
              {RECITERS.map((r) => (
                <button key={r.id} type="button" onClick={() => { onUpdateSettings({ reciterId: r.id }); setShowReciters(false); preloadedIdxRef.current = -1; preloadedIdx2Ref.current = -1; if (isPlaying) playAyahAtIndex(currentAyahIdx, r); else preloadAyah(currentAyahIdx, r); }}
                  className="w-full flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left cursor-pointer transition-transform active:scale-[0.99]"
                  style={{ borderColor: r.id === settings.reciterId ? 'var(--qg-gold)' : 'var(--qg-border)', backgroundColor: r.id === settings.reciterId ? 'var(--qg-gold-soft)' : 'transparent' }}>
                  <span className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-[#041410]" style={{ background: 'radial-gradient(circle at 35% 30%, #ebd091, #d8b268 55%, #9a742b)' }}>
                    <img decoding="async" src={`/reciters/${r.id}.jpg`} alt={r.name} className="w-full h-full rounded-full object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold truncate" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? r.bnName || r.name : T(r.name)}</span>
                    <span className="block text-xs" style={{ color: 'var(--qg-text-muted)' }}><span className="font-quran-uthmani">{r.arabicName}</span> · {settings.language === 'bn' ? ({ 'Murattal': 'মুরাত্তাল', 'Teacher / Clear': 'শিক্ষামূলক / স্পষ্ট', 'Young Voice': 'তরুণ কণ্ঠ' } as Record<string,string>)[r.style] || r.style : r.style}</span>
                  </span>
                  {r.id === settings.reciterId && <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--qg-glow)', boxShadow: '0 0 10px rgba(94,242,165,0.8)' }} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Word-by-Word Popup Modal */}
      {selectedWord && (
        <div
          className="qg-word-popup-overlay"
          role="dialog"
          aria-label={settings.language === 'bn' ? 'শব্দার্থ' : T("Word meaning")}
          onClick={() => setSelectedWord(null)}
        >
          <div
            className="qg-word-popup-card qgx-wp space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className="qgx-wp-ref text-xs font-mono-num">
                {settings.language === 'bn' ? `${bnDigits(surah.number)}:${bnDigits(selectedWord.ayah)} · শব্দ ${bnDigits(selectedWord.word.position)}` : T("{0}:{1} · Word {2}", surah.number, selectedWord.ayah, selectedWord.word.position)}
              </span>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'বন্ধ করুন' : T("Close word popup")}
                onClick={() => setSelectedWord(null)}
                className="p-1 rounded-lg hover:bg-white/5 cursor-pointer"
                style={{ color: 'var(--qg-text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="qgx-wp-ar text-center py-4 rounded-2xl border font-quran-uthmani text-5xl"
              style={{
                backgroundColor: 'var(--qg-glow-soft)',
                borderColor: 'var(--qg-glow)',
                color: 'var(--qg-glow)',
                textShadow: 'var(--qg-glow-shadow)',
              }}
              dir="rtl"
            >
              {selectedWord.word.textUthmani}
            </div>
            <div className="qgx-wp-rows space-y-2.5 text-sm">
              <div>
                <span className="qgx-wp-label">
                  {strings.wordMeaning}
                </span>
                <span className="qgx-wp-meaning">
                  {settings.language === 'bn' && selectedWord.word.meaningBn
                    ? selectedWord.word.meaningBn
                    : selectedWord.word.meaningEn || '—'}
                </span>
              </div>
              {selectedWord.word.transliteration && (
                <div>
                  <span className="qgx-wp-label">
                    {strings.transliteration}
                  </span>
                  <span className="qgx-wp-say">
                    {translitInScript(selectedWord.word.transliteration, settings.language)}
                  </span>
                </div>
              )}
              {selectedWord.word.grammar && (
                <div>
                  <span className="qgx-wp-label">
                    {strings.grammarNote}
                  </span>
                  <span className="qgx-wp-gram">{selectedWord.word.grammar}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tafsir Drawer Modal */}
      {tafsirAyah && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-label={settings.language === 'bn' ? 'আয়াতের তাফসীর' : T("Ayah Tafsir")}
          onClick={() => setTafsirAyah(null)}
        >
          <div
            className="w-full max-w-xl max-h-[82vh] overflow-y-auto rounded-3xl p-6 border space-y-4 qg-enter"
            style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--qg-border)' }}>
              <div>
                <h3 className="font-semibold text-base" style={{ color: 'var(--qg-gold)' }}>
                  {strings.tafsir} · {surahDisplayName(surah.number, settings.language)} {settings.language === 'bn' ? `${bnDigits(surah.number)}:${bnDigits(tafsirAyah.number)}` : `${surah.number}:${tafsirAyah.number}`}
                </h3>
              </div>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'তাফসীর বন্ধ করুন' : T("Close tafsir")}
                onClick={() => setTafsirAyah(null)}
                className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
                style={{ color: 'var(--qg-text-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {tafsirAyah.loading ? (
              <div className="py-10 text-center text-sm" style={{ color: 'var(--qg-text-muted)' }}>
                {settings.language === 'bn' ? 'তাফসীর লোড হচ্ছে…' : T("Loading tafsir…")}
              </div>
            ) : (
              <p
                className={`text-[15px] leading-relaxed whitespace-pre-line ${
                  settings.language === 'bn' ? 'font-bengali' : ''
                }`}
                style={{ color: 'var(--qg-text)' }}
              >
                {tafsirAyah.text}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Personal Note Modal */}
      {noteAyah && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-label={settings.language === 'bn' ? 'ব্যক্তিগত নোট' : T("Personal note")}
          onClick={() => setNoteAyah(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 border space-y-4"
            style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-semibold" style={{ color: 'var(--qg-text)' }}>
              {strings.addNote} · {settings.language === 'bn' ? `${bnDigits(surah.number)}:${bnDigits(noteAyah.number)}` : `${surah.number}:${noteAyah.number}`}
            </h3>
            <textarea
              value={noteAyah.draft}
              onChange={(e) => setNoteAyah({ ...noteAyah, draft: e.target.value })}
              rows={4}
              placeholder={settings.language === 'bn' ? 'এই আয়াত নিয়ে আপনার ভাবনা লিখুন…' : T("Write your reflection on this ayah…")}
              className="w-full rounded-xl border p-3 text-sm bg-transparent outline-none"
              style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteAyah(null)}
                className="px-4 py-2 rounded-xl text-sm border cursor-pointer"
                style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text-muted)' }}
              >
                {strings.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveNote(surah.number, noteAyah.number, noteAyah.draft);
                  setNoteAyah(null);
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--qg-gold)', color: '#041410' }}
              >
                {strings.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Ayah Image Card Modal */}
      {shareAyah && (
        <ShareAyahModal
          surahName={surahDisplayName(surah.number, settings.language)}
          surahNumber={surah.number}
          ayahNumber={shareAyah.number}
          arabicText={shareAyah.textUthmani}
          translation={shareAyah.translation}
          strings={strings}
          language={settings.language}
          onClose={() => setShareAyah(null)}
        />
      )}
    </div>
  );
};
