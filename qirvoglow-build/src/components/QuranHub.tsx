import React, { useEffect, useMemo, useRef, useState } from 'react';
import { T } from '../lib/ui';
import { preloadOfflineBundle } from '../lib/quranApi';
import { Bookmark, BookOpen, FileText, Search, Trash2 } from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { JUZ_START_SURAHS, SURAHS, surahDisplayName, surahMatchesSearch, surahMeaning, revelationLabel, ayahCountLabel } from '../data/surahs';
import { bnDigits } from '../lib/islamicMath';
import type { AyahNote, Bookmark as BookmarkItem, LastRead } from '../types';
import { QGAyahOrnament } from './Icons';

interface QuranHubProps {
  strings: TranslationStrings;
  language?: string;
  lastRead: LastRead | null;
  bookmarks: BookmarkItem[];
  notes: AyahNote[];
  onOpenSurah: (surahNumber: number, ayah?: number) => void;
  onRemoveBookmark: (id: string) => void;
  focusSurah?: number | null;
}

type HubTab = 'surahs' | 'juz' | 'bookmarks' | 'notes';

export const QuranHub: React.FC<QuranHubProps> = ({
  strings,
  language,
  lastRead,
  bookmarks,
  notes,
  onOpenSurah,
  onRemoveBookmark,
  focusSurah,
}) => {
  const [tab, setTab] = useState<HubTab>('surahs');
  const [query, setQuery] = useState('');
  // Render rows in chunks grown by a sentinel far below the fold: 114 rows
  // in the DOM at once made low-end WebView drop tiles while scrolling.
  // Search still filters all 114 instantly; only rendering is chunked.
  // Returning from a surah (Sheikh 2026-12-23): render enough rows that
  // the surah he came from exists in the list — with only 48 rows the
  // back scroll found nothing for surahs 97-114 (e.g. Ikhlas 112) and
  // landed at the top on Fatihah.
  const rowsForFocus = focusSurah ? Math.min(114, Math.ceil(focusSurah / 48) * 48) : 48;
  const [visibleRows, setVisibleRows] = useState(rowsForFocus);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { preloadOfflineBundle(); }, []);
  useEffect(() => { setVisibleRows(tab === 'surahs' && !query ? rowsForFocus : 48); }, [tab, query, rowsForFocus]);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      // Grow synchronously, never via requestIdleCallback: during a fast
      // fling the idle callback waits (busy main thread, 400ms timeout)
      // and the reader hits the end of the rendered rows -> blank page.
      if (entries.some((e) => e.isIntersecting)) setVisibleRows((v) => v + 48);
    }, { root: document.getElementById('qg-scroll'), rootMargin: '6000px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [tab, query, visibleRows]);

  const filteredSurahs = useMemo(() => {
    if (!query.trim()) return SURAHS;
    return SURAHS.filter((s) => surahMatchesSearch(s.number, query));
  }, [query]);

  return (
    <div className="qg-quran qg-enter space-y-6 pb-20">
      {/* Resume Reading Hero Strip */}
      {lastRead && (
        <button
          type="button"
          onClick={() => onOpenSurah(lastRead.surah, lastRead.ayah)}
          className="w-full text-left rounded-3xl p-5 sm:p-6 border flex items-center justify-between gap-4 transition-colors qg-mushaf-surface cursor-pointer group"
          style={{ borderColor: 'var(--qg-border-strong)' }}
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-medium" style={{ color: 'var(--qg-glow)' }}>
              {strings.continueReading}
            </span>
            <h2 className="text-xl font-semibold truncate" style={{ color: 'var(--qg-text)' }}>
              {language === 'bn' ? bnDigits(lastRead.surah) : lastRead.surah}. {surahDisplayName(lastRead.surah, language)}
            </h2>
            <p className="text-xs font-mono-num" style={{ color: 'var(--qg-text-muted)' }}>
              {language === 'bn' ? `আয়াত ${bnDigits(lastRead.ayah)} · পৃষ্ঠা ${bnDigits(lastRead.page)}` : T("Ayah {0} · Page {1}", lastRead.ayah, lastRead.page)}
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="font-quran-uthmani text-3xl hidden sm:inline" style={{ color: 'var(--qg-gold)' }}>
              {lastRead.surahArabic}
            </span>
            <span
              className="w-11 h-11 rounded-2xl flex items-center justify-center transition-transform group-hover:translate-x-0.5"
              style={{ backgroundColor: 'var(--qg-gold)', color: '#041410' }}
            >
              <BookOpen className="w-5 h-5" />
            </span>
          </div>
        </button>
      )}

      {/* Search + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="qg-tabbar flex items-center gap-1 p-1 rounded-xl border overflow-x-auto"
          style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
        >
          {(
            [
              { id: 'surahs', label: `${strings.surahs} (${language === 'bn' ? bnDigits(114) : 114})` },
              { id: 'juz', label: `${strings.juz} (${language === 'bn' ? bnDigits(30) : 30})` },
              { id: 'bookmarks', label: `${strings.bookmarks} (${language === 'bn' ? bnDigits(bookmarks.length) : bookmarks.length})` },
              { id: 'notes', label: `${strings.notes} (${language === 'bn' ? bnDigits(notes.length) : notes.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`qg-tab px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer${tab === item.id ? " qg-tab-active" : ""}`}
              style={{
                backgroundColor: tab === item.id ? 'var(--qg-gold-soft)' : 'transparent',
                color: tab === item.id ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--qg-text-subtle)' }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim()) setTab('surahs'); }}
            placeholder={strings.searchPlaceholder}
            className="qg-search w-full min-h-[42px] pl-10 pr-4 rounded-xl border text-sm bg-transparent outline-none"
            style={{
              backgroundColor: 'var(--qg-bg-elevated)',
              borderColor: 'var(--qg-border)',
              color: 'var(--qg-text)',
            }}
          />
        </div>
      </div>

      {/* Offline Core Surahs Hint */}
      {tab === 'surahs' && !query && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs" style={{ color: 'var(--qg-text-muted)' }}>
          <span>{language === 'bn' ? 'অফলাইন সূরা প্রস্তুত:' : T("Offline core ready:")}</span>
          {[1, 103, 108, 112, 113, 114].map((num) => {
            const s = SURAHS[num - 1];
            return (
              <button
                key={num}
                type="button"
                onClick={() => onOpenSurah(num)}
                className="underline decoration-[#d8b268]/40 underline-offset-4 hover:text-[#5ef2a5] cursor-pointer"
                style={{ color: 'var(--qg-gold)' }}
              >
                {surahDisplayName(s.number, language)}
              </button>
            );
          })}
        </div>
      )}

      {/* 114 Surahs Grid */}
      {tab === 'surahs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.slice(0, visibleRows).map((s) => (
            <button
              id={`qg-surah-${s.number}`}
              key={s.number}
              type="button"
              onPointerDown={() => preloadOfflineBundle()}
              onClick={() => onOpenSurah(s.number)}
              className="qg-cv-row rounded-2xl p-4 border text-left flex items-center justify-between gap-3 cursor-pointer"
              style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <QGAyahOrnament number={s.number} className="w-10 h-10" />
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate" style={{ color: 'var(--qg-text)' }}>
                    {surahDisplayName(s.number, language)}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--qg-text-muted)' }}>
                    {`${surahMeaning(s.number, language)} · ${ayahCountLabel(s.ayahCount, language)}`}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-quran-uthmani text-2xl leading-none" style={{ color: 'var(--qg-gold)' }}>
                  {s.nameArabic}
                </div>
                <div className="text-[11px] mt-1" style={{ color: 'var(--qg-text-subtle)' }}>
                  {revelationLabel(s.revelation, language)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'surahs' && visibleRows < filteredSurahs.length && (
        <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />
      )}

      {/* 30 Juz Grid */}
      {tab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {JUZ_START_SURAHS.map((j) => {
            const s = SURAHS[j.surah - 1];
            return (
              <button
                key={j.juz}
                type="button"
                onClick={() => onOpenSurah(j.surah, j.ayah)}
                className="qg-cv-row rounded-2xl p-4 border text-left flex items-center justify-between gap-3 cursor-pointer"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <QGAyahOrnament number={j.juz} className="w-10 h-10" />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate" style={{ color: 'var(--qg-text)' }}>
                      {language === 'bn' ? `পারা ${bnDigits(j.juz)}` : T("Juz {0}", j.juz)} · {j.label}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--qg-text-muted)' }}>
                      {language === 'bn' ? `শুরু: ${surahDisplayName(s.number, language)} ${bnDigits(j.surah)}:${bnDigits(j.ayah)}` : T("Starts at {0} {1}:{2}", surahDisplayName(s.number, language), j.surah, j.ayah)}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs shrink-0" style={{ color: 'var(--qg-gold)' }}>
                  {language === 'bn' ? `পৃষ্ঠা ${bnDigits(j.page)}` : `p.${j.page}`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bookmarks Tab */}
      {tab === 'bookmarks' && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div
              className="rounded-3xl p-10 text-center border space-y-2"
              style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
            >
              <Bookmark className="w-7 h-7 mx-auto opacity-45" style={{ color: 'var(--qg-gold)' }} />
              <p className="text-sm" style={{ color: 'var(--qg-text-muted)' }}>
                {strings.noBookmarks}
              </p>
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="rounded-2xl p-4 border flex items-start justify-between gap-3"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpenSurah(bm.surah, bm.ayah)}
                  className="text-left flex-1 min-w-0 space-y-1.5 cursor-pointer"
                >
                  <div className="text-xs font-medium" style={{ color: 'var(--qg-gold)' }}>
                    {surahDisplayName(bm.surah, language)} · {language === 'bn' ? bnDigits(bm.id) : bm.id}
                  </div>
                  <div className="font-quran-uthmani text-xl leading-relaxed truncate" dir="rtl" style={{ color: 'var(--qg-text)' }}>
                    {bm.arabicSnippet}
                  </div>
                  <div className="text-xs line-clamp-2" style={{ color: 'var(--qg-text-muted)' }}>
                    {bm.translationSnippet}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={language === 'bn' ? `বুকমার্ক সরান ${bnDigits(bm.id)}` : T("Remove bookmark {0}", bm.id)}
                  onClick={() => onRemoveBookmark(bm.id)}
                  className="p-2 rounded-xl hover:bg-white/5 cursor-pointer"
                  style={{ color: 'var(--qg-text-subtle)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Notes Tab */}
      {tab === 'notes' && (
        <div className="space-y-3">
          {notes.length === 0 ? (
            <div
              className="rounded-3xl p-10 text-center border space-y-2"
              style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
            >
              <FileText className="w-7 h-7 mx-auto opacity-45" style={{ color: 'var(--qg-gold)' }} />
              <p className="text-sm" style={{ color: 'var(--qg-text-muted)' }}>
                {strings.noNotes}
              </p>
            </div>
          ) : (
            notes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onOpenSurah(n.surah, n.ayah)}
                className="w-full rounded-2xl p-4 border text-left space-y-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
              >
                <div className="text-xs font-mono-num font-medium" style={{ color: 'var(--qg-gold)' }}>
                  {language === 'bn' ? `সূরা ${bnDigits(n.surah)} · আয়াত ${bnDigits(n.ayah)}` : T("Surah {0} · Ayah {1}", n.surah, n.ayah)}
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--qg-text)' }}>
                  {n.text}
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
