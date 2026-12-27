import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Heart, Search } from 'lucide-react';
import { T } from '../lib/ui';
import { DUAS, DUA_CATEGORIES } from '../data/duas';
import { MORE_DUAS } from '../data/duasMore';
import { DUA_CATEGORY_LABELS, duaSearchText, duaTitle, duaTranslation, duaUi } from '../data/duaI18n';
import { cleanAyahText } from '../lib/quranApi';
import { translitInScript } from '../lib/translitScript';
import { QGAyahOrnament } from './Icons';
import type { DuaItem, LanguageCode } from '../types';

const ALL: DuaItem[] = [...DUAS, ...MORE_DUAS];
export const ALL_DUA_COUNT = ALL.length;

// Duas the Prophet (peace be upon him) recited regularly (sources on each).
const PROPHET = ['x_afiyah', 'm2', 'e1', 'w1', 's1', 'x_quls', 'x_salam', 'x_toiletin', 'x_istig', 'q1', 'x_qalb', 'x_hamm'];

const TOPICS: Array<[DuaItem['category'], string, string, string]> = [
  ['morning', 'সকালের আযকার', 'Morning Adhkar', 'الصباح'],
  ['evening', 'সন্ধ্যার আযকার', 'Evening Adhkar', 'المساء'],
  ['waking', 'ঘুম থেকে উঠে', 'Waking Up', 'الاستيقاظ'],
  ['sleep', 'ঘুমানোর আগে', 'Before Sleep', 'النوم'],
  ['purity', 'টয়লেট ও ওযু', 'Toilet & Wudu', 'الطهارة'],
  ['salah', 'আযান ও নামাজ', 'Adhan & Prayer', 'الصلاة'],
  ['mosque', 'মসজিদ', 'Mosque', 'المسجد'],
  ['home', 'ঘরে আসা-যাওয়া', 'Home', 'المنزل'],
  ['food', 'খাবার ও রোজা', 'Food & Fasting', 'الطعام'],
  ['travel', 'সফর', 'Travel', 'السفر'],
  ['protection', 'নিরাপত্তা ও ঈমান', 'Protection & Faith', 'الحفظ'],
  ['forgiveness', 'ক্ষমা ও তাওবা', 'Forgiveness', 'الاستغفار'],
  ['worry', 'দুশ্চিন্তা, ঋণ ও বিপদ', 'Worry, Debt & Hardship', 'الكرب'],
  ['sick', 'অসুখ ও শোক', 'Illness & Loss', 'المرض'],
  ['daily', 'দৈনন্দিন জীবন', 'Everyday Life', 'اليومية'],
  ['gratitude', 'শুকরিয়া', 'Gratitude', 'الشكر'],
  ['quran', 'কুরআনের দোয়া', 'Duas from the Quran', 'القرآن'],
];

const titleOf = (key: string, bn: boolean, en: string, bnLabel: string, lang: LanguageCode) =>
  bn ? bnLabel : (DUA_CATEGORY_LABELS[key]?.[lang] || T(en));

interface Props {
  language: LanguageCode;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
}

export const AllDuas: React.FC<Props> = ({ language, favorites, onToggleFavorite }) => {
  const bn = language === 'bn';
  const [topic, setTopic] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const num = (n: number) => (bn ? String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : String(n));
  const top = () => document.getElementById('qg-scroll')?.scrollTo(0, 0);
  const listScroll = useRef(0);

  // Phone back button: dua page -> list -> topics, never straight out of the app.
  useEffect(() => {
    const onPop = () => {
      const st = history.state || {};
      setTopic(st.qgDua || null); setOpen(st.qgOpen || null);
      // Returning from a dua page: go back to where the list was.
      if (st.qgDua && !st.qgOpen) requestAnimationFrame(() => document.getElementById('qg-scroll')?.scrollTo(0, listScroll.current));
      else top();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Leaving this tab: drop our history steps so back is not "stuck".
      if (history.state?.qgDepth) history.go(-history.state.qgDepth);
    };
  }, []);

  const enter = (id: string) => { history.pushState({ qgDua: id, qgDepth: 1 }, ''); setTopic(id); setOpen(null); top(); };
  const openDua = (id: string) => {
    listScroll.current = document.getElementById('qg-scroll')?.scrollTop || 0;
    history.pushState({ qgDua: topic, qgOpen: id, qgDepth: (history.state?.qgDepth || 0) + 1 }, '');
    setOpen(id); top();
  };
  // Previous / next keeps one history step, so back still returns to the list.
  const stepTo = (id: string) => { history.replaceState({ ...history.state, qgOpen: id }, ''); setOpen(id); top(); };

  const listFor = (id: string): DuaItem[] => {
    if (id === 'nabi') return PROPHET.map((p) => ALL.find((d) => d.id === p)).filter(Boolean) as DuaItem[];
    if (id === 'fav') return ALL.filter((d) => favorites.includes(d.id));
    return ALL.filter((d) => d.category === id);
  };

  const topics = [
    { id: 'nabi', name: bn ? 'নবী ﷺ-এর নিয়মিত দোয়া' : T('Regular duas of the Prophet ﷺ'), arabic: 'النبي ﷺ' },
    { id: 'fav', name: bn ? 'পছন্দের দোয়া' : T('Favorite duas'), arabic: '♥' },
    ...TOPICS.map(([id, b, en, a]) => ({ id: id as string, name: titleOf(id, bn, en, b, language), arabic: a })),
  ];

  const copy = async (d: DuaItem) => {
    try {
      await navigator.clipboard.writeText(`${d.arabic}\n${translitInScript(d.transliteration, language)}\n${duaTranslation(d, language)}\n${d.source}`);
      setCopied(d.id);
      window.setTimeout(() => setCopied(null), 1500);
    } catch { /* ignore */ }
  };

  const timesLabel = (d: DuaItem) => (d.category === 'quran' && d.count <= 1 ? '' : bn ? `${num(d.count)} বার পড়ুন` : d.count === 1 ? T('Read once') : T('Read {0} times', d.count));

  const duaRows = (list: DuaItem[]) => (
    <div className="space-y-3">
      {list.map((d, i) => (
        <button key={d.id} type="button" data-dua={d.id} onClick={() => openDua(d.id)} className="qg-lib-card w-full rounded-2xl border p-4 text-left flex items-center gap-3 cursor-pointer" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
          <QGAyahOrnament number={i + 1} className="w-10 h-10" />
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-base leading-snug" style={{ color: 'var(--qg-text)' }}>{duaTitle(d, language)}</span>
            {timesLabel(d) && <span className="qgx-times">{timesLabel(d)}</span>}
          </span>
          <ChevronRight className="w-5 h-5 shrink-0 rtl:rotate-180" style={{ color: 'var(--qg-gold)' }} />
        </button>
      ))}
    </div>
  );

  const arabicNum = (n: number) => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[Number(x)]);

  const arabicBlock = (d: DuaItem) => {
    const cls = 'qg-dua-ar font-quran-uthmani';
    if (!d.parts) return <div className="qg-dua-part"><p className={cls} dir="rtl">{cleanAyahText(d.arabic)}</p></div>;
    return d.parts.map((part, i) => (
      <div key={i} className="qg-dua-part">
        {part.nameEn && <div className="qg-dua-surah">{bn ? part.nameBn : part.nameEn}</div>}
        {part.bismillah && <p className={`${cls} qg-dua-bism`} dir="rtl">{cleanAyahText(part.bismillah)}</p>}
        <p className={cls} dir="rtl">
          {part.ayahs.map(([n, text]) => (
            <React.Fragment key={n}>{cleanAyahText(text)} <span className="qg-dua-num">{arabicNum(n)}</span>{' '}</React.Fragment>
          ))}
        </p>
      </div>
    ));
  };

  const duaPage = (list: DuaItem[], heading: string) => {
    const i = list.findIndex((d) => d.id === open);
    const d = i >= 0 ? list[i] : ALL.find((x) => x.id === open);
    if (!d) return null;
    const fav = favorites.includes(d.id);
    const prev = i > 0 ? list[i - 1] : null;
    const next = i >= 0 && i < list.length - 1 ? list[i + 1] : null;
    const source = bn ? d.source.replace('Sahih al-Bukhari', 'সহীহ বুখারী').replace('Sahih Muslim', 'সহীহ মুসলিম').replace('Abu Dawud', 'আবু দাউদ').replace('Sunan ', 'সুনান ').replace('At-Tirmidhi', 'তিরমিযী').replace('Ibn Hibban', 'ইবনে হিব্বান').replace('Quran', 'কুরআন') : d.source;
    return (
      <div className="qg-enter space-y-4 qg-allduas qg-dua-page">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={bn ? 'ফিরে যান' : T('Back')} onClick={() => history.back()} className="qg-lib-iconbtn cursor-pointer shrink-0" style={{ color: 'var(--qg-gold)' }}>
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-xs" style={{ color: 'var(--qg-text-muted)' }}><bdi>{heading}</bdi>{i >= 0 ? ` · ${num(i + 1)}/${num(list.length)}` : ''}</div>
            <h2 className="text-xl font-bold leading-snug" style={{ color: 'var(--qg-text)' }}>{duaTitle(d, language)}</h2>
          </div>
        </div>
        <article className="qg-lib-card rounded-3xl border p-4 space-y-4" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
          {timesLabel(d) && <div className="qgx-times-big">🔁 {timesLabel(d)}</div>}
          {arabicBlock(d)}
          <p className="text-[15px] italic leading-relaxed" style={{ color: 'var(--qg-gold)' }}>{translitInScript(d.transliteration, language)}</p>
          <p className="text-base leading-relaxed" style={{ color: 'var(--qg-text)' }}>{duaTranslation(d, language)}</p>
          <div className="flex items-center justify-between gap-2">
            <span className="qg-lib-source">{source}</span>
            <span className="flex gap-2 shrink-0">
              <button type="button" aria-label={duaUi('favorite', language)} onClick={() => onToggleFavorite(d.id)} className="qg-lib-iconbtn cursor-pointer" style={{ color: fav ? 'var(--qg-gold)' : 'var(--qg-text-subtle)' }}>
                <Heart className="w-4 h-4" fill={fav ? 'currentColor' : 'none'} />
              </button>
              <button type="button" aria-label={duaUi('copy', language)} onClick={() => copy(d)} className="qg-lib-iconbtn cursor-pointer" style={{ color: 'var(--qg-text-subtle)' }}>
                {copied === d.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </span>
          </div>
        </article>
        <div className="qg-dua-nav">
          <button type="button" className="qg-dua-prev" disabled={!prev} onClick={() => prev && stepTo(prev.id)}>
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" /> <span>{bn ? 'আগের দোয়া' : T('Previous')}</span>
          </button>
          <button type="button" className="qg-dua-next" disabled={!next} onClick={() => next && stepTo(next.id)}>
            <span>{bn ? 'পরের দোয়া' : T('Next')}</span> <ChevronRight className="w-5 h-5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    );
  };

  const current = topics.find((t) => t.id === topic);
  if (open) {
    const sq = query.trim().toLowerCase();
    const list = current ? listFor(current.id) : sq ? ALL.filter((d) => duaSearchText(d).includes(sq)) : ALL;
    return duaPage(list, current ? current.name : (bn ? 'খোঁজার ফল' : T('All Duas')));
  }
  if (current) {
    const list = listFor(current.id);
    return (
      <div className="qg-enter space-y-4 qg-allduas">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={bn ? 'ফিরে যান' : T('Back')} onClick={() => history.back()} className="qg-lib-iconbtn cursor-pointer shrink-0" style={{ color: 'var(--qg-gold)' }}>
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <h2 className="flex-1 min-w-0 text-lg font-bold leading-snug" style={{ color: 'var(--qg-text)' }}>{current.name}</h2>
        </div>
        {list.length ? duaRows(list) : <p className="text-sm text-center py-6" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'এখনো কোনো দোয়া রাখা হয়নি। দোয়ার ♥ চাপলে এখানে আসবে।' : T('Nothing here yet. Tap ♥ on a dua to keep it here.')}</p>}
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  return (
    <div className="qg-enter space-y-3 qg-allduas">
      <div className="text-center">
        <h2 className="text-xl font-bold" style={{ color: 'var(--qg-text)' }}>{bn ? 'সকল দোয়া' : T('All Duas')}</h2>
        <p className="text-xs" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'কুরআন, হাদিস ও হিসনুল মুসলিম থেকে' : T('From the Quran, Hadith and Hisnul Muslim')}</p>
      </div>
      <div className="relative">
        <Search className="qg-lib-search-icon w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--qg-text-subtle)' }} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? 'দোয়া খুঁজুন…' : T('Search duas…')}
          className="qg-lib-search-input w-full pl-11 pr-4 text-sm outline-none" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }} />
      </div>
      {q ? duaRows(ALL.filter((d) => duaSearchText(d).includes(q))) : topics.map((t, i) => (
        <button key={t.id} type="button" onClick={() => enter(t.id)} data-dua-topic={t.id}
          className="qg-cv-row w-full rounded-2xl p-4 border text-left flex items-center justify-between gap-3 cursor-pointer"
          style={{ backgroundColor: t.id === 'nabi' ? 'var(--qg-gold-soft)' : 'var(--qg-bg-elevated)', borderColor: t.id === 'nabi' ? 'var(--qg-gold)' : 'var(--qg-border)' }}>
          <div className="flex items-center gap-3.5 min-w-0">
            <QGAyahOrnament number={i + 1} className="w-10 h-10" />
            <div className="min-w-0">
              <div className="font-semibold text-sm leading-snug" style={{ color: 'var(--qg-text)' }}>{t.name}</div>
              <div className="text-xs" style={{ color: 'var(--qg-text-muted)' }}>{bn ? `${num(listFor(t.id).length)}টি দোয়া` : listFor(t.id).length === 1 ? T('1 dua') : T('{0} duas', listFor(t.id).length)}</div>
            </div>
          </div>
          <div className="font-quran-uthmani text-lg text-center leading-loose" dir="rtl" style={{ color: 'var(--qg-gold)' }}>{t.arabic}</div>
        </button>
      ))}
    </div>
  );
};
