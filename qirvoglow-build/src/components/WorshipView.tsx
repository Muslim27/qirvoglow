import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { QgDialog, type QgDialogData } from './QgDialog';
import { QgSelect } from './QgSelect';
import { PrayerSummaryCard } from './PrayerSummaryCard';
import { QgTimePicker } from './QgTimePicker';
import { QuizFireworks } from './QuizFireworks';
import { customJamaatCsv, rawCustomJamaatMinutes, jamaatModeOf, effectiveLockOffsets, jamaatHoursFor, lockDefaultsFor, lockOffsetsCsvFor } from '../lib/lockOffsets';
export const lockOffsetsCsv = lockOffsetsCsvFor;

import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Compass,
  Gem,
  ListChecks,
  LocateFixed,
  MoonStar,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  CloudSun,
  Sunrise,
  Sunset,
  ChevronDown,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { NAMES_OF_ALLAH } from '../data/namesOfAllah';
import {
  CALC_METHODS,
  CITY_PRESETS,
  KAABA_LAT,
  KAABA_LNG,
  calculateDistanceToKaabaKm,
  calculatePrayerTimes,
  calculateQiblaBearing,
  bnDigits,
  formatPrayerHour,
  getCompassDirection,
  getGreatCirclePoints,
  getNextPrayer,
  type AsrSchool,
  type CalcMethodId,
} from '../lib/islamicMath';
import { playAdhanChime, playBeadTuk, playQuizSound, speakArabic, startAlarmTone, stopAlarmTone, triggerHaptic } from '../lib/sound';
import { getAdhanState, preloadAdhan, subscribeAdhan, toggleAdhan } from '../lib/adhanPlayer';
import { translitInScript } from '../lib/translitScript';
import type {
  AdhanSoundId,
  AppSettings,
  DhikrHistoryEntry,
  FajrChallengeType,
  UserProgress,
  WorshipSubView,
} from '../types';

interface WorshipViewProps {
  subView: WorshipSubView;
  onChangeSubView: (view: WorshipSubView) => void;
  settings: AppSettings;
  strings: TranslationStrings;
  progress: UserProgress;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddDhikrHistory: (entry: Omit<DhikrHistoryEntry, 'id' | 'completedAt'>) => void;
  onRecordFajrWake: () => void;
  onRecordQuizResult: (correct: boolean, streakScore: number) => void;
}

const CITY_FLAGS: Record<string,string> = { dhaka:'🇧🇩', makkah:'🇸🇦', madinah:'🇸🇦', istanbul:'🇹🇷', london:'🇬🇧', newyork:'🇺🇸', jakarta:'🇮🇩', kualalumpur:'🇲🇾', cairo:'🇪🇬', karachi:'🇵🇰', delhi:'🇮🇳', paris:'🇫🇷', madrid:'🇪🇸', moscow:'🇷🇺', dubai:'🇦🇪', tokyo:'🇯🇵' };
const METHOD_FLAGS: Record<string,string> = { MWL:'🌐', ISNA:'🇺🇸', Egypt:'🇪🇬', Makkah:'🇸🇦', Karachi:'🇵🇰', Tehran:'🇮🇷', Singapore:'🇸🇬' };
const DHIKR_PRESETS: { id: string; arabic: string; label: string; labelBn: string; meaning: string; meaningBn: string; fixedTarget?: number }[] = [
  { id: 'subhan', arabic: 'سُبْحَانَ اللَّهِ', label: 'SubhanAllah', labelBn: 'সুবহানাল্লাহ', meaning: 'Glory be to Allah', meaningBn: 'আল্লাহ পবিত্র' },
  { id: 'alhamd', arabic: 'الْحَمْدُ لِلَّهِ', label: 'Alhamdulillah', labelBn: 'আলহামদুলিল্লাহ', meaning: 'All praise is for Allah', meaningBn: 'সমস্ত প্রশংসা আল্লাহর' },
  { id: 'akbar', arabic: 'اللَّهُ أَكْبَرُ', label: 'Allahu Akbar', labelBn: 'আল্লাহু আকবার', meaning: 'Allah is the Greatest', meaningBn: 'আল্লাহ সর্বশ্রেষ্ঠ' },
  { id: 'astagh', arabic: 'أَسْتَغْفِرُ اللَّهَ', label: 'Astaghfirullah', labelBn: 'আস্তাগফিরুল্লাহ', meaning: 'I seek Allah’s forgiveness', meaningBn: 'আল্লাহর কাছে ক্ষমা চাই' },
  { id: 'tahlil', arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', label: 'La ilaha illallah', labelBn: 'লা ইলাহা ইল্লাল্লাহ', meaning: 'There is no deity except Allah', meaningBn: 'আল্লাহ ছাড়া কোনো উপাস্য নেই' },
  { id: 'durood', arabic: 'صَلَّى ٱللَّٰهُ عَلَيْهِ وَسَلَّمَ', label: 'Sallallahu Alaihi Wasallam', labelBn: 'সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম', meaning: 'May Allah bless him and grant him peace', meaningBn: 'আল্লাহ তাঁর উপর রহমত ও শান্তি বর্ষণ করুন', fixedTarget: 100 },
];

// Per-name start seconds in /audio/names99.mp3 (intro/outro trimmed; from word timestamps of Sheikh's recording)
const NAMES_AUDIO_STARTS = [0.22, 1.62, 3.2, 4.82, 6.32, 8.22, 9.54, 11.38, 13.08, 14.56, 16.72, 18.42, 20.06, 21.64, 23.16, 25.04, 26.62, 28.36, 29.9, 35.78, 37.18, 38.58, 40.18, 41.7, 43.18, 44.34, 45.92, 47.46, 48.7, 49.44, 50.06, 50.76, 51.86, 53.54, 55.04, 56.3, 57.78, 60.3, 61.62, 63.04, 64.4, 65.92, 67.18, 68.82, 70.38, 71.86, 73.16, 74.36, 75.9, 77.68, 92.64, 94.04, 95.44, 96.78, 98.26, 99.64, 101.0, 102.02, 103.16, 104.64, 105.62, 107.44, 108.22, 109.84, 111.62, 113.22, 114.7, 115.96, 117.52, 119.18, 120.7, 122.26, 123.34, 128.0, 129.92, 131.48, 132.7, 134.28, 135.04, 136.54, 138.06, 139.26, 140.42, 142.26, 143.42, 147.08, 148.52, 150.22, 151.14, 152.32, 154.56, 158.08, 159.68, 160.66, 162.04, 163.04, 164.94, 166.6, 168.22];
const NAMES_AUDIO_END = 170.0;


// Real brand logo glyphs (inline SVG, brand colours) for lock/limit app lists
export const AppLogo: React.FC<{ pkg: string; size?: number }> = ({ pkg, size = 36 }) => {
  const common = { width: size, height: size, viewBox: '0 0 24 24', style: { borderRadius: size * 0.28, flexShrink: 0, display: 'block' } } as const;
  switch (pkg) {
    case 'com.facebook.katana':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#1877F2"/><path fill="#fff" d="M13.6 21v-6.9h2.3l.35-2.7h-2.65V9.7c0-.78.22-1.3 1.34-1.3h1.43V5.95c-.25-.03-1.1-.11-2.08-.11-2.06 0-3.47 1.26-3.47 3.57v1.99H8.5v2.7h2.32V21h2.78z"/></svg>);
    case 'com.google.android.youtube':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#FF0000"/><path fill="#fff" d="M10 8.2v7.6L16.4 12z"/></svg>);
    case 'com.zhiliaoapp.musically':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#010101"/><path fill="#25F4EE" d="M15.9 3.6c.35 1.9 1.55 3.15 3.6 3.35v2.75c-1.35.02-2.6-.4-3.6-1.18v5.9c0 3.1-2.2 5.08-5 5.08A4.9 4.9 0 0 1 6 14.6c0-2.78 2.2-4.9 5.05-4.82l.95.07v2.9c-1.55-.47-3.1.63-3.1 2 0 1.18.92 2.05 2.05 2.05 1.3 0 2.15-.93 2.15-2.5V3.6h2.8z" transform="translate(-.55 .35)"/><path fill="#FE2C55" d="M15.9 3.6c.35 1.9 1.55 3.15 3.6 3.35v2.75c-1.35.02-2.6-.4-3.6-1.18v5.9c0 3.1-2.2 5.08-5 5.08A4.9 4.9 0 0 1 6 14.6c0-2.78 2.2-4.9 5.05-4.82l.95.07v2.9c-1.55-.47-3.1.63-3.1 2 0 1.18.92 2.05 2.05 2.05 1.3 0 2.15-.93 2.15-2.5V3.6h2.8z" transform="translate(.55 -.3)"/><path fill="#fff" d="M15.9 3.6c.35 1.9 1.55 3.15 3.6 3.35v2.75c-1.35.02-2.6-.4-3.6-1.18v5.9c0 3.1-2.2 5.08-5 5.08A4.9 4.9 0 0 1 6 14.6c0-2.78 2.2-4.9 5.05-4.82l.95.07v2.9c-1.55-.47-3.1.63-3.1 2 0 1.18.92 2.05 2.05 2.05 1.3 0 2.15-.93 2.15-2.5V3.6h2.8z"/></svg>);
    case 'com.instagram.android':
      return (<svg {...common}><defs><linearGradient id="qgIg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#FEDA75"/><stop offset=".45" stopColor="#FA7E1E"/><stop offset=".7" stopColor="#D62976"/><stop offset="1" stopColor="#4F5BD5"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#qgIg)"/><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4" fill="none" stroke="#fff" strokeWidth="1.7"/><circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.7"/><circle cx="16.7" cy="7.3" r="1.15" fill="#fff"/></svg>);
    case 'org.telegram.messenger':
      return (<svg {...common}><circle cx="12" cy="12" r="12" fill="#229ED9"/><path fill="#fff" d="M17.8 6.2 4.9 11.15c-.55.22-.53 1 .03 1.18l3.28 1.03 1.27 3.9c.14.42.7.53 1 .18l1.83-2.5 3.72 2.72c.4.3 1 .06 1.1-.43l1.6-9.9c.1-.6-.48-1.05-1.03-.73zM9.05 12.7l7.6-4.8c.13-.08.26.1.14.2l-6.4 5.78-.25 2.55-1.09-3.73z"/></svg>);
    case 'com.whatsapp':
      return (<svg {...common}><circle cx="12" cy="12" r="12" fill="#25D366"/><path fill="#fff" d="M12.04 4.6a7.35 7.35 0 0 0-6.3 11.1L4.6 19.9l4.3-1.12A7.35 7.35 0 1 0 12.04 4.6zm0 13.35c-1.15 0-2.28-.3-3.26-.88l-.23-.14-2.43.63.65-2.37-.15-.24a6.02 6.02 0 1 1 5.42 3zm3.3-4.5c-.18-.09-1.07-.53-1.24-.59-.17-.06-.29-.09-.42.09-.12.18-.48.59-.58.71-.11.12-.22.14-.4.05a4.92 4.92 0 0 1-2.42-2.11c-.18-.31.18-.29.53-.96.06-.12.03-.22-.02-.31l-.56-1.35c-.15-.36-.3-.31-.42-.32h-.36c-.12 0-.32.05-.49.23-.17.18-.64.63-.64 1.53s.66 1.77.75 1.9c.09.12 1.3 2.16 3.27 2.95.47.19.83.3 1.12.38.47.15.9.13 1.24.08.38-.06 1.07-.44 1.22-.86.15-.42.15-.78.11-.86-.05-.08-.17-.12-.35-.21z"/></svg>);
    case 'com.facebook.orca':
      return (<svg {...common}><defs><linearGradient id="qgMs" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#0099FF"/><stop offset=".55" stopColor="#A033FF"/><stop offset="1" stopColor="#FF5280"/></linearGradient></defs><circle cx="12" cy="12" r="12" fill="url(#qgMs)"/><path fill="#fff" d="M12 4.8c-4 0-7.2 2.95-7.2 6.6 0 2.08 1.05 3.93 2.7 5.13V19.6l2.5-1.37c.63.17 1.3.27 2 .27 4 0 7.2-2.95 7.2-6.6S16 4.8 12 4.8zm.82 8.87-1.84-1.97-3.6 1.97 3.96-4.2 1.89 1.97 3.55-1.97-3.96 4.2z"/></svg>);
    case 'com.imo.android.imoim':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#1b9bd8"/><text x="12" y="16" textAnchor="middle" fontSize="9" fontWeight="900" fontStyle="italic" fill="#fff">imo</text></svg>);
    case 'com.twitter.android':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#000"/><path fill="#fff" d="M17.9 4h2.7l-6 6.8L21.6 20h-5.5l-4.3-5.6L6.9 20H4.2l6.4-7.3L4 4h5.7l3.9 5.1L17.9 4zm-1 14.4h1.5L8.6 5.5H7L16.9 18.4z"/></svg>);
    case 'com.snapchat.android':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#FFFC00"/><path fill="#fff" stroke="#111" strokeWidth=".7" d="M12 4.2c2.6 0 4.4 1.9 4.4 4.6 0 .9-.1 1.7 0 2.5.5.3 1.2.2 1.7-.1.4-.2 1 .1.9.6-.1.8-1.2 1.3-1.9 1.7.2.7.7 1.2 1.4 1.5.4.2.4.8 0 1-.8.4-1.9.2-2.7.6-.6.3-1 .9-1.8.9s-1.2-.6-1.8-.9c-.8-.4-1.9-.2-2.7-.6-.4-.2-.4-.8 0-1 .7-.3 1.2-.8 1.4-1.5-.7-.4-1.8-.9-1.9-1.7-.1-.5.5-.8.9-.6.5.3 1.2.4 1.7.1.1-.8 0-1.6 0-2.5 0-2.7 1.8-4.6 4.4-4.6z"/></svg>);
    case 'com.reddit.frontpage':
      return (<svg {...common}><circle cx="12" cy="12" r="12" fill="#FF4500"/><ellipse cx="12" cy="14.2" rx="5.6" ry="4.2" fill="#fff"/><circle cx="9.9" cy="13.8" r="1.05" fill="#FF4500"/><circle cx="14.1" cy="13.8" r="1.05" fill="#FF4500"/><path d="M9.6 16.6c1.5 1 3.3 1 4.8 0" stroke="#FF4500" strokeWidth=".9" fill="none" strokeLinecap="round"/><path d="M12.6 10.2 15 6.4l3 .7" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round"/><circle cx="18.6" cy="7.2" r="1.35" fill="#fff"/><circle cx="6.2" cy="14.8" r="1.5" fill="#fff"/><circle cx="17.8" cy="14.8" r="1.5" fill="#fff"/></svg>);
    case 'com.pinterest':
      return (<svg {...common}><circle cx="12" cy="12" r="12" fill="#E60023"/><path fill="#fff" d="M12 5.2c-3.75 0-6.8 3.05-6.8 6.8 0 2.87 1.78 5.32 4.3 6.32-.06-.54-.11-1.37.02-1.96l.82-3.47s-.21-.42-.21-1.04c0-.97.56-1.7 1.27-1.7.6 0 .89.45.89.99 0 .6-.39 1.5-.58 2.34-.17.7.35 1.27 1.04 1.27 1.25 0 2.2-1.31 2.2-3.21 0-1.68-1.2-2.85-2.93-2.85-2 0-3.17 1.5-3.17 3.04 0 .6.23 1.25.52 1.6.06.07.07.13.05.2l-.19.79c-.03.13-.1.15-.23.09-1.03-.48-1.67-1.98-1.67-3.19 0-2.6 1.89-4.98 5.44-4.98 2.86 0 5.08 2.04 5.08 4.76 0 2.84-1.79 5.13-4.28 5.13-.84 0-1.62-.43-1.89-.94l-.52 1.96c-.19.72-.69 1.62-1.03 2.17.78.24 1.6.37 2.45.37 3.75 0 6.8-3.05 6.8-6.8S15.75 5.2 12 5.2z" transform="translate(0 .4) scale(.96)"/></svg>);
    case 'com.linkedin.android':
      return (<svg {...common}><rect width="24" height="24" rx="5" fill="#0A66C2"/><circle cx="7.6" cy="7.4" r="1.7" fill="#fff"/><rect x="6" y="10" width="3.2" height="8.6" fill="#fff"/><path fill="#fff" d="M11 18.6V10h3.1v1.2c.5-.8 1.5-1.4 2.8-1.4 2.2 0 3.4 1.4 3.4 4.1v4.7h-3.2v-4.2c0-1.2-.4-2-1.5-2-.9 0-1.4.6-1.6 1.2-.1.2-.1.5-.1.8v4.2H11z"/></svg>);
    case 'com.discord':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#5865F2"/><path fill="#fff" d="M18.6 6.1A15.6 15.6 0 0 0 14.7 4.9l-.2.4c1.7.4 2.5.8 2.5.8a12.6 12.6 0 0 0-10.1 0s.8-.4 2.5-.8l-.2-.4A15.6 15.6 0 0 0 5.4 6.1C2.9 9.9 2.2 13.6 2.5 17.3a15.8 15.8 0 0 0 4.8 2.4l.8-1.3c-.9-.3-1.7-.7-2.4-1.2l.6-.5c2.9 1.3 6 1.3 8.9 0l.6.5c-.7.5-1.5.9-2.4 1.2l.8 1.3a15.8 15.8 0 0 0 4.8-2.4c.4-4.3-.7-8-2.4-11.2zM8.7 15.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" transform="translate(1.2 1) scale(.9)"/></svg>);
    case 'com.viber.voip':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#7360F2"/><path fill="#fff" d="M12 3.8c4.5 0 8.2 3.3 8.2 7.4 0 4.1-3.7 7.4-8.2 7.4-.8 0-1.6-.1-2.3-.3L6 20.4c-.3.2-.8 0-.8-.4l.3-3.1C4.2 15.5 3.8 13.4 3.8 11.2 3.8 7.1 7.5 3.8 12 3.8zm3.9 10.6c-.2-.6-1.2-1-1.9-1.1-.5-.1-1 .3-1.3.7-.2.3-.6.4-1 .2-1.2-.6-2.3-1.7-2.9-2.9-.2-.4-.1-.8.2-1 .4-.3.8-.8.7-1.3-.1-.7-.5-1.7-1.1-1.9-.6-.2-1.3.1-1.7.7-.6.9-.5 2.2.3 3.7 1 1.9 2.7 3.6 4.6 4.6 1.5.8 2.8.9 3.7.3.6-.4.9-1.1.4-2z" transform="translate(0 .2) scale(.97)"/></svg>);
    case 'video.like':
      return (<svg {...common}><defs><linearGradient id="qgLk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF2D78"/><stop offset="1" stopColor="#FF6A00"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#qgLk)"/><path fill="#fff" d="M12 19.6S4.6 15 4.6 9.9C4.6 7.2 6.7 5.2 9.2 5.2c1.2 0 2.2.5 2.8 1.3.6-.8 1.6-1.3 2.8-1.3 2.5 0 4.6 2 4.6 4.7 0 5.1-7.4 9.7-7.4 9.7zm-1.7-12.4v6.6l5.2-3.3-5.2-3.3z" fillRule="evenodd"/></svg>);
    case 'sg.bigo.live':
      return (<svg {...common}><rect width="24" height="24" rx="6" fill="#00C2A8"/><path fill="#fff" d="M7 5.5h5.2c2.3 0 4 1.3 4 3.3 0 1.2-.6 2.2-1.6 2.8 1.3.5 2.2 1.7 2.2 3.2 0 2.2-1.9 3.7-4.4 3.7H7v-13zm3 5.2h2c.8 0 1.3-.5 1.3-1.2S12.8 8.3 12 8.3h-2v2.4zm0 5h2.2c.9 0 1.5-.5 1.5-1.3s-.6-1.3-1.5-1.3H10v2.6z"/></svg>);
    default: {
      const brand: Record<string, [string, string]> = {
        'com.instagram.barcelona': ['#111111', '@'], 'com.twitter.android': ['#000000', 'X'],
        'com.snapchat.android': ['#e8c832', 'S'], 'com.reddit.frontpage': ['#ff4500', 'r'],
        'com.pinterest': ['#e60023', 'P'], 'com.linkedin.android': ['#0a66c2', 'in'],
        'com.discord': ['#5865f2', 'D'], 'com.imo.android.imoim': ['#1b9bd8', 'imo'],
        'com.viber.voip': ['#7360f2', 'V'], 'video.like': ['#ff2d55', 'L'], 'sg.bigo.live': ['#00c2a8', 'B'],
      };
      const [bg, glyph] = brand[pkg] || ['#0b6b4f', '•'];
      return (<svg {...common}><rect width="24" height="24" rx="6" fill={bg}/><text x="12" y="16.5" textAnchor="middle" fontSize={glyph.length > 1 ? 8 : 13} fontWeight="800" fill="#fff">{glyph}</text></svg>);
    }
  }
};

export const WorshipView: React.FC<WorshipViewProps> = ({
  subView,
  onChangeSubView,
  settings,
  strings,
  progress,
  onUpdateSettings,
  onAddDhikrHistory,
  onRecordFajrWake,
  onRecordQuizResult,
}) => {
  const [now, setNow] = useState(() => new Date());
  // Adhan state lives in a module singleton: page switches / minimize
  // must not reset the Stop button while adhan plays in background.
  const adhanState = useSyncExternalStore(subscribeAdhan, getAdhanState, getAdhanState);
  const adhanPlaying = adhanState !== 'idle';
  useEffect(() => { preloadAdhan(); }, []);
  const namesAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const namesStopTimer = React.useRef<number | null>(null);
  const [playingName, setPlayingName] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  // Daily app limit picker (v47 compact rows + hour/minute sheet)
  const LIMIT_APPS: [string, string][] = [['com.facebook.katana','Facebook'],['com.facebook.orca','Messenger'],['com.instagram.android','Instagram'],['com.instagram.barcelona','Threads'],['com.whatsapp','WhatsApp'],['com.google.android.youtube','YouTube'],['com.zhiliaoapp.musically','TikTok'],['org.telegram.messenger','Telegram'],['com.imo.android.imoim','imo'],['com.twitter.android','X'],['com.snapchat.android','Snapchat'],['com.reddit.frontpage','Reddit'],['com.pinterest','Pinterest'],['com.linkedin.android','LinkedIn'],['com.discord','Discord'],['com.viber.voip','Viber'],['video.like','Likee'],['sg.bigo.live','Bigo Live']];
  const [limitPicker, setLimitPicker] = useState<{ pkg: string; label: string } | null>(null);
  const [pickH, setPickH] = useState(0);
  const [pickM, setPickM] = useState(20);
  const [todayUsage, setTodayUsage] = useState<Record<string, number>>({});
  const bn = settings.language === 'bn';
  // Auto-silence + Enable Prayer Lock strings in all 11 languages.
  const lockUi: Record<string, { enable: string; enableSub: string; on: string; off: string; silence: string; silenceSub: string; dndNeed: string; dndOk: string }> = {
    en: { enable: 'Enable Prayer Lock', enableSub: 'Social apps stay blocked for 20 minutes at prayer time', on: 'ON', off: 'OFF', silence: '🔕 Silence phone automatically during prayer', silenceSub: 'Turns on only for the 20-minute prayer window, then restores your previous sound by itself. Calls can still arrive, but with no ring or vibration.', dndNeed: '⚠️ One-time permission needed — tap here and allow QirvoGlow in “Do Not Disturb access”.', dndOk: '✓ Do Not Disturb access is ON — auto-silence is ready.' },
    bn: { enable: 'নামাজ লক চালু', enableSub: 'নামাজের সময় ২০ মিনিট সোশ্যাল অ্যাপ বন্ধ থাকবে', on: 'চালু', off: 'বন্ধ', silence: '🔕 নামাজের সময় ফোন অটোমেটিক নীরব', silenceSub: 'শুধু নামাজের ২০ মিনিটের জন্য চালু হবে, পরে আগের সাউন্ড নিজে নিজে ফিরে আসবে। কল আসতে পারে, কিন্তু রিং বা ভাইব্রেশন হবে না।', dndNeed: '⚠️ একবারের অনুমতি লাগবে — এখানে টিপ দিয়ে “Do Not Disturb access”-এ QirvoGlow চালু করুন।', dndOk: '✓ Do Not Disturb অনুমতি চালু আছে — অটো-নীরব তৈরি।' },
    ru: { enable: 'Включить блокировку на время намаза', enableSub: 'Соцсети блокируются на 20 минут во время намаза', on: 'ВКЛ', off: 'ВЫКЛ', silence: '🔕 Автоматически отключать звук во время намаза', silenceSub: 'Включается только на 20 минут намаза, затем сам восстанавливает прежний звук. Звонки могут поступать, но без звонка и вибрации.', dndNeed: '⚠️ Нужно разовое разрешение — нажмите здесь и разрешите QirvoGlow в «Доступ к режиму Не беспокоить».', dndOk: '✓ Доступ к режиму «Не беспокоить» включён — автотишина готова.' },
    es: { enable: 'Activar bloqueo de oración', enableSub: 'Las redes sociales se bloquean 20 minutos en la oración', on: 'ACTIVADO', off: 'DESACTIVADO', silence: '🔕 Silenciar el teléfono automáticamente en la oración', silenceSub: 'Se activa solo durante los 20 minutos de oración y luego restaura tu sonido anterior. Las llamadas pueden llegar, pero sin timbre ni vibración.', dndNeed: '⚠️ Se necesita un permiso único: toca aquí y permite QirvoGlow en «Acceso a No molestar».', dndOk: '✓ El acceso a No molestar está activado: el silencio automático está listo.' },
    ur: { enable: 'نماز لاک فعال کریں', enableSub: 'نماز کے وقت 20 منٹ سوشل ایپس بند رہیں گی', on: 'آن', off: 'آف', silence: '🔕 نماز کے وقت فون خودکار خاموش', silenceSub: 'صرف نماز کے 20 منٹ کے لیے آن ہوگا، پھر پہلی آواز خود واپس آ جائے گی۔ کال آ سکتی ہے مگر رنگ یا وائبریشن نہیں ہوگی۔', dndNeed: '⚠️ ایک بار کی اجازت درکار ہے — یہاں ٹیپ کر کے “Do Not Disturb access” میں QirvoGlow آن کریں۔', dndOk: '✓ Do Not Disturb اجازت آن ہے — خودکار خاموشی تیار ہے۔' },
    hi: { enable: 'नमाज़ लॉक चालू करें', enableSub: 'नमाज़ के समय 20 मिनट सोशल ऐप बंद रहेंगे', on: 'चालू', off: 'बंद', silence: '🔕 नमाज़ के समय फ़ोन अपने-आप साइलेंट', silenceSub: 'सिर्फ़ नमाज़ के 20 मिनट के लिए चालू होगा, फिर पिछली आवाज़ अपने-आप वापस आ जाएगी। कॉल आ सकती है, लेकिन रिंग या वाइब्रेशन नहीं होगा।', dndNeed: '⚠️ एक बार की अनुमति चाहिए — यहाँ टैप करके “Do Not Disturb access” में QirvoGlow चालू करें।', dndOk: '✓ Do Not Disturb अनुमति चालू है — ऑटो-साइलेंट तैयार है।' },
    id: { enable: 'Aktifkan Kunci Salat', enableSub: 'Aplikasi sosial diblokir 20 menit saat salat', on: 'AKTIF', off: 'MATI', silence: '🔕 Senyapkan ponsel otomatis saat salat', silenceSub: 'Hanya aktif selama 20 menit salat, lalu suara sebelumnya kembali sendiri. Panggilan tetap bisa masuk, tetapi tanpa dering atau getaran.', dndNeed: '⚠️ Perlu izin satu kali — ketuk di sini dan izinkan QirvoGlow di “Akses Jangan Ganggu”.', dndOk: '✓ Akses Jangan Ganggu aktif — senyap otomatis siap.' },
    tr: { enable: 'Namaz Kilidini Aç', enableSub: 'Namazda sosyal uygulamalar 20 dakika engellenir', on: 'AÇIK', off: 'KAPALI', silence: '🔕 Namazda telefonu otomatik sessize al', silenceSub: 'Yalnızca 20 dakikalık namaz süresince açılır, sonra önceki ses kendiliğinden geri gelir. Aramalar gelebilir ama zil veya titreşim olmaz.', dndNeed: '⚠️ Tek seferlik izin gerekli — buraya dokunun ve “Rahatsız Etmeyin erişimi”nde QirvoGlow’a izin verin.', dndOk: '✓ Rahatsız Etmeyin erişimi açık — otomatik sessiz hazır.' },
    fr: { enable: 'Activer le verrouillage de prière', enableSub: 'Réseaux sociaux bloqués 20 minutes pendant la prière', on: 'ACTIVÉ', off: 'DÉSACTIVÉ', silence: '🔕 Mettre le téléphone en silence pendant la prière', silenceSub: 'S’active seulement pendant les 20 minutes de prière, puis rétablit votre son précédent. Les appels peuvent arriver, mais sans sonnerie ni vibration.', dndNeed: '⚠️ Autorisation unique requise — touchez ici et autorisez QirvoGlow dans « Accès Ne pas déranger ».', dndOk: '✓ L’accès Ne pas déranger est activé — le silence automatique est prêt.' },
    ms: { enable: 'Aktifkan Kunci Solat', enableSub: 'Aplikasi sosial disekat 20 minit waktu solat', on: 'HIDUP', off: 'MATI', silence: '🔕 Senyapkan telefon automatik waktu solat', silenceSub: 'Hanya hidup selama 20 minit solat, kemudian bunyi asal kembali sendiri. Panggilan masih boleh masuk, tetapi tanpa dering atau getaran.', dndNeed: '⚠️ Kebenaran sekali sahaja diperlukan — ketik di sini dan benarkan QirvoGlow dalam “Akses Jangan Ganggu”.', dndOk: '✓ Akses Jangan Ganggu hidup — senyap automatik sedia.' },
    ar: { enable: 'تفعيل قفل الصلاة', enableSub: 'تُحجب تطبيقات التواصل ٢٠ دقيقة وقت الصلاة', on: 'مفعّل', off: 'معطّل', silence: '🔕 كتم الهاتف تلقائيًا وقت الصلاة', silenceSub: 'يعمل فقط خلال ٢٠ دقيقة الصلاة، ثم يعيد الصوت السابق تلقائيًا. قد تصل المكالمات لكن دون رنين أو اهتزاز.', dndNeed: '⚠️ يلزم إذن لمرة واحدة — اضغط هنا واسمح لـ QirvoGlow في «الوصول إلى عدم الإزعاج».', dndOk: '✓ إذن عدم الإزعاج مفعّل — الكتم التلقائي جاهز.' },
  };
  const lui = lockUi[settings.language] || lockUi.en;
  // Custom mosque jamaat strings, all 11 languages.
  const jamUi: Record<string, { title: string; sub: string; auto: string; mine: string; reset: string; resetAll: string; waqt: string; jamaat: string; warn: string; cancel: string; save: string; modeAuto: string; modeMine: string; modeAutoSub: string; modeMineSub: string; badgeAuto: string; badgeMine: string; explain: string }> = {
    en: { title: 'Set My Mosque Jamaat', sub: 'Choose how jamaat time is decided. Lock and auto-silence start 5 minutes before jamaat, for 20 minutes.', auto: 'Auto', mine: 'Mine', reset: 'Auto', resetAll: 'Clear my set times', waqt: 'Waqt', jamaat: 'Jamaat', warn: 'Jamaat cannot be before the waqt starts — pick a later time.', cancel: 'Cancel', save: 'Save', modeAuto: '🌍 Auto — by my area', modeMine: '🕌 My mosque', modeAutoSub: 'Travelling or another mosque? Jamaat is estimated automatically for the area you are in now.', modeMineSub: 'Use the jamaat times you set below for your own mosque.', badgeAuto: 'Jamaat: Auto (by area)', badgeMine: 'Jamaat: set by me', explain: '“Auto” means the app estimates jamaat for your current area. “Set by me” means your own mosque time below is used.' },
    bn: { title: 'নিজের মসজিদের জামাত সেট করুন', sub: 'জামাতের সময় কীভাবে ঠিক হবে বেছে নিন। জামাতের ৫ মিনিট আগে লক আর অটো-নীরব শুরু হবে, ২০ মিনিট থাকবে।', auto: 'অটো', mine: 'নিজের', reset: 'অটো', resetAll: 'আমার সেট করা সময় মুছুন', waqt: 'ওয়াক্ত', jamaat: 'জামাত', warn: 'জামাত ওয়াক্ত শুরুর আগে হতে পারে না — পরের সময় বেছে নিন।', cancel: 'বাতিল', save: 'সেভ করুন', modeAuto: '🌍 অটো — এলাকা অনুযায়ী', modeMine: '🕌 নিজের মসজিদ', modeAutoSub: 'অন্য জায়গায় বা অন্য মসজিদে গেলে, এখন যে এলাকায় আছেন সেই এলাকা অনুযায়ী জামাত অটোমেটিক হিসাব হবে।', modeMineSub: 'নিচে নিজের মসজিদের যে জামাতের সময় সেট করেছেন, সেটাই চলবে।', badgeAuto: 'জামাত: অটো (এলাকা অনুযায়ী)', badgeMine: 'জামাত: নিজের সেট করা', explain: '“অটো” মানে অ্যাপ আপনার এখনকার এলাকা অনুযায়ী জামাত হিসাব করবে। “নিজের সেট করা” মানে নিচে দেওয়া আপনার মসজিদের সময়টাই চলবে।' },
    ru: { title: 'Настроить джамаат моей мечети', sub: 'Выберите, как определяется время джамаата. Блокировка и автотишина — за 5 минут до джамаата, на 20 минут.', auto: 'Авто', mine: 'Моё', reset: 'Авто', resetAll: 'Удалить мои времена', waqt: 'Время', jamaat: 'Джамаат', warn: 'Джамаат не может быть раньше начала времени намаза — выберите позже.', cancel: 'Отмена', save: 'Сохранить', modeAuto: '🌍 Авто — по моему району', modeMine: '🕌 Моя мечеть', modeAutoSub: 'В поездке или в другой мечети? Джамаат рассчитается автоматически для района, где вы сейчас.', modeMineSub: 'Используются времена джамаата вашей мечети, указанные ниже.', badgeAuto: 'Джамаат: Авто (по району)', badgeMine: 'Джамаат: задано мной', explain: '«Авто» — приложение оценивает джамаат для вашего текущего района. «Задано мной» — используется время вашей мечети ниже.' },
    es: { title: 'Configurar la yamaat de mi mezquita', sub: 'Elige cómo se decide la hora de yamaat. Bloqueo y silencio empiezan 5 minutos antes, durante 20 minutos.', auto: 'Auto', mine: 'Mío', reset: 'Auto', resetAll: 'Borrar mis horas', waqt: 'Waqt', jamaat: 'Yamaat', warn: 'La yamaat no puede ser antes del inicio del waqt: elige una hora posterior.', cancel: 'Cancelar', save: 'Guardar', modeAuto: '🌍 Auto — según mi zona', modeMine: '🕌 Mi mezquita', modeAutoSub: '¿De viaje u otra mezquita? La yamaat se estima automáticamente para la zona donde estás ahora.', modeMineSub: 'Se usan las horas de yamaat de tu mezquita puestas abajo.', badgeAuto: 'Yamaat: Auto (por zona)', badgeMine: 'Yamaat: puesta por mí', explain: '«Auto» significa que la app estima la yamaat de tu zona actual. «Puesta por mí» significa que se usa la hora de tu mezquita de abajo.' },
    ur: { title: 'میری مسجد کی جماعت سیٹ کریں', sub: 'منتخب کریں جماعت کا وقت کیسے طے ہوگا۔ لاک اور خودکار خاموشی جماعت سے 5 منٹ پہلے شروع ہو کر 20 منٹ رہے گی۔', auto: 'خودکار', mine: 'میرا', reset: 'خودکار', resetAll: 'میرے سیٹ اوقات مٹائیں', waqt: 'وقت', jamaat: 'جماعت', warn: 'جماعت وقت شروع ہونے سے پہلے نہیں ہو سکتی — بعد کا وقت چنیں۔', cancel: 'منسوخ', save: 'محفوظ کریں', modeAuto: '🌍 خودکار — علاقے کے مطابق', modeMine: '🕌 میری مسجد', modeAutoSub: 'سفر میں یا دوسری مسجد میں؟ جماعت اس علاقے کے مطابق خودکار حساب ہوگی جہاں آپ ابھی ہیں۔', modeMineSub: 'نیچے اپنی مسجد کے جو جماعت اوقات سیٹ کیے ہیں وہی چلیں گے۔', badgeAuto: 'جماعت: خودکار (علاقے کے مطابق)', badgeMine: 'جماعت: میرا سیٹ کیا ہوا', explain: '“خودکار” یعنی ایپ آپ کے موجودہ علاقے کے مطابق جماعت کا حساب کرے گی۔ “میرا سیٹ کیا ہوا” یعنی نیچے دیا آپ کی مسجد کا وقت چلے گا۔' },
    hi: { title: 'मेरी मस्जिद की जमात सेट करें', sub: 'चुनें जमात का समय कैसे तय होगा। लॉक और ऑटो-साइलेंट जमात से 5 मिनट पहले शुरू होकर 20 मिनट रहेगा।', auto: 'ऑटो', mine: 'मेरा', reset: 'ऑटो', resetAll: 'मेरे सेट समय मिटाएँ', waqt: 'वक़्त', jamaat: 'जमात', warn: 'जमात वक़्त शुरू होने से पहले नहीं हो सकती — बाद का समय चुनें।', cancel: 'रद्द करें', save: 'सहेजें', modeAuto: '🌍 ऑटो — मेरे इलाके अनुसार', modeMine: '🕌 मेरी मस्जिद', modeAutoSub: 'सफ़र में या दूसरी मस्जिद में? जमात उस इलाके अनुसार अपने-आप हिसाब होगी जहाँ आप अभी हैं।', modeMineSub: 'नीचे अपनी मस्जिद के जो जमात समय सेट किए हैं वही चलेंगे।', badgeAuto: 'जमात: ऑटो (इलाके अनुसार)', badgeMine: 'जमात: मेरा सेट किया', explain: '“ऑटो” मतलब ऐप आपके अभी के इलाके अनुसार जमात हिसाब करेगा। “मेरा सेट किया” मतलब नीचे दिया आपकी मस्जिद का समय चलेगा।' },
    id: { title: 'Atur Jamaah Masjid Saya', sub: 'Pilih cara waktu jamaah ditentukan. Kunci dan senyap otomatis mulai 5 menit sebelum jamaah, selama 20 menit.', auto: 'Otomatis', mine: 'Saya', reset: 'Otomatis', resetAll: 'Hapus waktu saya', waqt: 'Waktu', jamaat: 'Jamaah', warn: 'Jamaah tidak bisa sebelum waktu salat mulai — pilih waktu yang lebih lambat.', cancel: 'Batal', save: 'Simpan', modeAuto: '🌍 Otomatis — menurut daerah saya', modeMine: '🕌 Masjid saya', modeAutoSub: 'Bepergian atau masjid lain? Jamaah diperkirakan otomatis untuk daerah Anda sekarang.', modeMineSub: 'Gunakan waktu jamaah masjid Anda yang diatur di bawah.', badgeAuto: 'Jamaah: Otomatis (menurut daerah)', badgeMine: 'Jamaah: diatur oleh saya', explain: '“Otomatis” artinya aplikasi memperkirakan jamaah daerah Anda sekarang. “Diatur oleh saya” artinya waktu masjid Anda di bawah yang dipakai.' },
    tr: { title: 'Camimin Cemaatini Ayarla', sub: 'Cemaat vaktinin nasıl belirleneceğini seçin. Kilit ve otomatik sessiz, cemaatten 5 dakika önce başlayıp 20 dakika sürer.', auto: 'Otomatik', mine: 'Benim', reset: 'Otomatik', resetAll: 'Ayarladığım vakitleri sil', waqt: 'Vakit', jamaat: 'Cemaat', warn: 'Cemaat, vakit başlamadan önce olamaz — daha geç bir saat seçin.', cancel: 'İptal', save: 'Kaydet', modeAuto: '🌍 Otomatik — bölgeme göre', modeMine: '🕌 Camim', modeAutoSub: 'Yolculukta veya başka camide mi? Cemaat, şimdi bulunduğunuz bölgeye göre otomatik hesaplanır.', modeMineSub: 'Aşağıda ayarladığınız kendi cami cemaat vakitleri kullanılır.', badgeAuto: 'Cemaat: Otomatik (bölgeye göre)', badgeMine: 'Cemaat: benim ayarladığım', explain: '“Otomatik”, uygulamanın şimdiki bölgenize göre cemaati hesaplaması demektir. “Benim ayarladığım”, aşağıdaki cami vaktinizin kullanılması demektir.' },
    fr: { title: 'Régler la jamaat de ma mosquée', sub: 'Choisissez comment l’heure de jamaat est décidée. Verrouillage et silence commencent 5 minutes avant, pendant 20 minutes.', auto: 'Auto', mine: 'Mien', reset: 'Auto', resetAll: 'Effacer mes horaires', waqt: 'Waqt', jamaat: 'Jamaat', warn: 'La jamaat ne peut pas être avant le début du waqt — choisissez plus tard.', cancel: 'Annuler', save: 'Enregistrer', modeAuto: '🌍 Auto — selon ma zone', modeMine: '🕌 Ma mosquée', modeAutoSub: 'En voyage ou autre mosquée ? La jamaat est estimée automatiquement pour la zone où vous êtes.', modeMineSub: 'Utiliser les horaires de jamaat de votre mosquée réglés ci-dessous.', badgeAuto: 'Jamaat : Auto (par zone)', badgeMine: 'Jamaat : réglée par moi', explain: '« Auto » signifie que l’app estime la jamaat de votre zone actuelle. « Réglée par moi » signifie que l’horaire de votre mosquée ci-dessous est utilisé.' },
    ms: { title: 'Tetapkan Jamaah Masjid Saya', sub: 'Pilih cara waktu jamaah ditentukan. Kunci dan senyap automatik bermula 5 minit sebelum jamaah, selama 20 minit.', auto: 'Automatik', mine: 'Saya', reset: 'Automatik', resetAll: 'Padam masa saya', waqt: 'Waktu', jamaat: 'Jamaah', warn: 'Jamaah tidak boleh sebelum waktu solat bermula — pilih masa yang lebih lewat.', cancel: 'Batal', save: 'Simpan', modeAuto: '🌍 Automatik — ikut kawasan saya', modeMine: '🕌 Masjid saya', modeAutoSub: 'Bermusafir atau masjid lain? Jamaah dianggarkan automatik untuk kawasan anda sekarang.', modeMineSub: 'Gunakan waktu jamaah masjid anda yang ditetapkan di bawah.', badgeAuto: 'Jamaah: Automatik (ikut kawasan)', badgeMine: 'Jamaah: ditetapkan oleh saya', explain: '“Automatik” bermaksud aplikasi menganggarkan jamaah kawasan anda sekarang. “Ditetapkan oleh saya” bermaksud waktu masjid anda di bawah digunakan.' },
    ar: { title: 'تعيين جماعة مسجدي', sub: 'اختر كيف يُحدَّد وقت الجماعة. يبدأ القفل والكتم التلقائي قبل الجماعة بـ٥ دقائق لمدة ٢٠ دقيقة.', auto: 'تلقائي', mine: 'خاص بي', reset: 'تلقائي', resetAll: 'حذف أوقاتي', waqt: 'الوقت', jamaat: 'الجماعة', warn: 'لا يمكن أن تكون الجماعة قبل دخول الوقت — اختر وقتًا لاحقًا.', cancel: 'إلغاء', save: 'حفظ', modeAuto: '🌍 تلقائي — حسب منطقتي', modeMine: '🕌 مسجدي', modeAutoSub: 'في سفر أو مسجد آخر؟ تُقدَّر الجماعة تلقائيًا للمنطقة التي أنت فيها الآن.', modeMineSub: 'استخدم أوقات جماعة مسجدك التي عيّنتها بالأسفل.', badgeAuto: 'الجماعة: تلقائي (حسب المنطقة)', badgeMine: 'الجماعة: عيّنتها بنفسي', explain: '«تلقائي» يعني أن التطبيق يقدّر الجماعة لمنطقتك الحالية. «عيّنتها بنفسي» يعني استخدام وقت مسجدك بالأسفل.' },
  };
  const jui = jamUi[settings.language] || jamUi.en;
  // After-prayer summary strings, all 11 languages.
  const sumUi: Record<string, { title: string; sub: string; callPerm: string; msgPerm: string; ready: string; empty: string; missed: string; message: string; appCall: string; clear: string; privacy: string }> = {
    en: { title: 'After-Prayer Summary', sub: 'When the 20-minute prayer window ends, see together who called or messaged during prayer.', callPerm: '📞 Allow call log (missed calls)', msgPerm: '💬 Allow notification access (messages)', ready: 'Prayer finished — during prayer:', empty: 'No calls or messages during prayer. Alhamdulillah 🤲', missed: 'Missed call', message: 'Message', appCall: 'Call', clear: 'Clear summary', privacy: 'Only on this phone, never uploaded. Only who + app + time is kept (not the message text), only during prayer, deleted after 24 hours.' },
    bn: { title: 'নামাজের পর সারাংশ', sub: 'নামাজের ২০ মিনিট শেষ হলে একসাথে দেখুন — নামাজের সময় কে কল/মেসেজ দিয়েছিল।', callPerm: '📞 কল লগের অনুমতি দিন (মিসড কল)', msgPerm: '💬 নোটিফিকেশন অনুমতি দিন (মেসেজ)', ready: 'নামাজ শেষ — নামাজের সময়:', empty: 'নামাজের সময় কোনো কল/মেসেজ আসেনি। আলহামদুলিল্লাহ 🤲', missed: 'মিসড কল', message: 'মেসেজ', appCall: 'কল', clear: 'সারাংশ মুছে ফেলুন', privacy: 'শুধু এই ফোনেই থাকে, কোথাও পাঠানো হয় না। শুধু কে + কোন অ্যাপ + সময় রাখা হয় (মেসেজের লেখা নয়), শুধু নামাজের সময়টুকু, ২৪ ঘণ্টা পর নিজে মুছে যায়।' },
    ru: { title: 'Сводка после намаза', sub: 'Когда 20 минут намаза закончатся, увидите вместе, кто звонил или писал во время намаза.', callPerm: '📞 Разрешить журнал звонков (пропущенные)', msgPerm: '💬 Разрешить доступ к уведомлениям (сообщения)', ready: 'Намаз завершён — во время намаза:', empty: 'Во время намаза звонков и сообщений не было. Альхамдулиллях 🤲', missed: 'Пропущенный звонок', message: 'Сообщение', appCall: 'Звонок', clear: 'Очистить сводку', privacy: 'Только на этом телефоне, никуда не отправляется. Хранится только кто + приложение + время (не текст сообщения), только во время намаза, удаляется через 24 часа.' },
    es: { title: 'Resumen después de la oración', sub: 'Al terminar los 20 minutos de oración, ve junto quién llamó o escribió durante la oración.', callPerm: '📞 Permitir registro de llamadas (perdidas)', msgPerm: '💬 Permitir acceso a notificaciones (mensajes)', ready: 'Oración terminada — durante la oración:', empty: 'Sin llamadas ni mensajes durante la oración. Alhamdulillah 🤲', missed: 'Llamada perdida', message: 'Mensaje', appCall: 'Llamada', clear: 'Borrar resumen', privacy: 'Solo en este teléfono, nunca se sube. Solo se guarda quién + app + hora (no el texto), solo durante la oración, se borra tras 24 horas.' },
    ur: { title: 'نماز کے بعد خلاصہ', sub: 'نماز کے 20 منٹ ختم ہونے پر ایک ساتھ دیکھیں — نماز کے وقت کس نے کال/پیغام کیا تھا۔', callPerm: '📞 کال لاگ کی اجازت دیں (مسڈ کال)', msgPerm: '💬 نوٹیفکیشن اجازت دیں (پیغامات)', ready: 'نماز ختم — نماز کے وقت:', empty: 'نماز کے وقت کوئی کال/پیغام نہیں آیا۔ الحمدللہ 🤲', missed: 'مسڈ کال', message: 'پیغام', appCall: 'کال', clear: 'خلاصہ مٹائیں', privacy: 'صرف اسی فون پر رہتا ہے، کہیں نہیں بھیجا جاتا۔ صرف کون + ایپ + وقت رکھا جاتا ہے (پیغام کا متن نہیں)، صرف نماز کے وقت، 24 گھنٹے بعد خود مٹ جاتا ہے۔' },
    hi: { title: 'नमाज़ के बाद सारांश', sub: 'नमाज़ के 20 मिनट ख़त्म होने पर एक साथ देखें — नमाज़ के समय किसने कॉल/मैसेज किया था।', callPerm: '📞 कॉल लॉग अनुमति दें (मिस्ड कॉल)', msgPerm: '💬 नोटिफ़िकेशन अनुमति दें (मैसेज)', ready: 'नमाज़ ख़त्म — नमाज़ के समय:', empty: 'नमाज़ के समय कोई कॉल/मैसेज नहीं आया। अल्हम्दुलिल्लाह 🤲', missed: 'मिस्ड कॉल', message: 'मैसेज', appCall: 'कॉल', clear: 'सारांश मिटाएँ', privacy: 'सिर्फ़ इसी फ़ोन पर रहता है, कहीं नहीं भेजा जाता। सिर्फ़ कौन + ऐप + समय रखा जाता है (मैसेज का लेख नहीं), सिर्फ़ नमाज़ के समय, 24 घंटे बाद खुद मिट जाता है।' },
    id: { title: 'Ringkasan Setelah Salat', sub: 'Saat 20 menit salat selesai, lihat bersama siapa yang menelepon atau mengirim pesan saat salat.', callPerm: '📞 Izinkan log panggilan (tak terjawab)', msgPerm: '💬 Izinkan akses notifikasi (pesan)', ready: 'Salat selesai — selama salat:', empty: 'Tidak ada panggilan/pesan saat salat. Alhamdulillah 🤲', missed: 'Panggilan tak terjawab', message: 'Pesan', appCall: 'Panggilan', clear: 'Hapus ringkasan', privacy: 'Hanya di ponsel ini, tidak pernah diunggah. Hanya siapa + aplikasi + waktu (bukan isi pesan), hanya saat salat, terhapus setelah 24 jam.' },
    tr: { title: 'Namaz Sonrası Özet', sub: '20 dakikalık namaz süresi bitince, namazda kim aradı/mesaj attı birlikte görün.', callPerm: '📞 Arama kaydına izin ver (cevapsız)', msgPerm: '💬 Bildirim erişimine izin ver (mesajlar)', ready: 'Namaz bitti — namaz sırasında:', empty: 'Namazda arama/mesaj gelmedi. Elhamdülillah 🤲', missed: 'Cevapsız arama', message: 'Mesaj', appCall: 'Arama', clear: 'Özeti sil', privacy: 'Yalnızca bu telefonda kalır, asla yüklenmez. Yalnızca kim + uygulama + saat saklanır (mesaj metni değil), yalnızca namazda, 24 saat sonra silinir.' },
    fr: { title: 'Résumé après la prière', sub: 'À la fin des 20 minutes de prière, voyez ensemble qui a appelé ou écrit pendant la prière.', callPerm: '📞 Autoriser le journal d’appels (manqués)', msgPerm: '💬 Autoriser l’accès aux notifications (messages)', ready: 'Prière terminée — pendant la prière :', empty: 'Aucun appel ni message pendant la prière. Alhamdulillah 🤲', missed: 'Appel manqué', message: 'Message', appCall: 'Appel', clear: 'Effacer le résumé', privacy: 'Uniquement sur ce téléphone, jamais envoyé. Seuls qui + app + heure sont gardés (pas le texte), uniquement pendant la prière, effacé après 24 h.' },
    ms: { title: 'Ringkasan Selepas Solat', sub: 'Apabila 20 minit solat tamat, lihat bersama siapa yang menelefon atau mesej waktu solat.', callPerm: '📞 Benarkan log panggilan (terlepas)', msgPerm: '💬 Benarkan akses notifikasi (mesej)', ready: 'Solat selesai — waktu solat:', empty: 'Tiada panggilan/mesej waktu solat. Alhamdulillah 🤲', missed: 'Panggilan terlepas', message: 'Mesej', appCall: 'Panggilan', clear: 'Padam ringkasan', privacy: 'Hanya dalam telefon ini, tidak pernah dimuat naik. Hanya siapa + aplikasi + masa disimpan (bukan teks mesej), hanya waktu solat, dipadam selepas 24 jam.' },
    ar: { title: 'ملخص بعد الصلاة', sub: 'عند انتهاء ٢٠ دقيقة الصلاة، شاهد معًا من اتصل أو راسل وقت الصلاة.', callPerm: '📞 السماح بسجل المكالمات (الفائتة)', msgPerm: '💬 السماح بالوصول إلى الإشعارات (الرسائل)', ready: 'انتهت الصلاة — وقت الصلاة:', empty: 'لا مكالمات ولا رسائل وقت الصلاة. الحمد لله 🤲', missed: 'مكالمة فائتة', message: 'رسالة', appCall: 'مكالمة', clear: 'مسح الملخص', privacy: 'يبقى في هذا الهاتف فقط ولا يُرفع أبدًا. يُحفظ فقط من + التطبيق + الوقت (لا نص الرسالة)، وقت الصلاة فقط، ويُحذف بعد ٢٤ ساعة.' },
  };
  const sumUnknown: Record<string, string> = { en: 'Unknown', bn: 'অজানা নম্বর', ru: 'Неизвестный номер', es: 'Número desconocido', ur: 'نامعلوم نمبر', hi: 'अज्ञात नंबर', id: 'Nomor tak dikenal', tr: 'Bilinmeyen numara', fr: 'Numéro inconnu', ms: 'Nombor tidak dikenali', ar: 'رقم غير معروف' };
  const sui = { ...(sumUi[settings.language] || sumUi.en), unknown: sumUnknown[settings.language] || sumUnknown.en };
  const [prayerSummary, setPrayerSummary] = useState<any>(null);
  const refreshSummary = () => { try { const raw = (window as any).QirvoBridge?.getPrayerSummary?.(); if (raw) setPrayerSummary(JSON.parse(raw)); } catch {} };
  const [jamaatWarn, setJamaatWarn] = useState<string | null>(null);
  const [jamaatOpen, setJamaatOpen] = useState(false);
  const [showAddLimit, setShowAddLimit] = useState(false);
  const [advOpen, setAdvOpen] = useState(false);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [openOffset, setOpenOffset] = useState<string | null>(null);
  const [lockPerms, setLockPerms] = useState<Record<string, boolean>>({});
  const refreshPerms = () => { try { const csv: string = (window as any).QirvoBridge?.getLockPermissions?.() || ''; const map: Record<string, boolean> = {}; csv.split(',').forEach((part) => { const [k, v] = part.split('='); if (k) map[k] = v === '1'; }); if (Object.keys(map).length) setLockPerms((prev) => (JSON.stringify(prev) === JSON.stringify(map) ? prev : map)); } catch {} };
  useEffect(() => { if (subView !== 'lock') return; try { (window as any).QirvoBridge?.setPrayerDnd?.(!!(settings as any).prayerDnd); (window as any).QirvoBridge?.setSummaryEnabled?.(!!(settings as any).prayerSummary); } catch {} refreshPerms(); refreshSummary(); const t = setInterval(() => { refreshPerms(); refreshSummary(); }, 5000); return () => clearInterval(t); }, [subView]);
  const [qgDialog, setQgDialog] = useState<QgDialogData | null>(null);
  const [instantLock, setInstantLock] = useState<{ minutes: number; until: number } | null>(() => { try { const v = JSON.parse(localStorage.getItem('qgInstantLock') || 'null'); return v && v.until > Date.now() ? v : null; } catch { return null; } });
  const startInstantLock = (minutes: number) => {
    const apps: string[] = (settings as any).prayerLockApps || [];
    if (!apps.length) {
      setQgDialog({
        icon: '🔒',
        title: bn ? 'আগে অ্যাপ বেছে নিন' : 'Choose an app first',
        message: bn ? 'লক করার আগে নিচে থেকে অন্তত একটি অ্যাপ বেছে নিন (যেমন Facebook)।' : 'Choose at least one app below first (e.g. Facebook) before locking.',
        okLabel: bn ? 'ঠিক আছে, অ্যাপ বেছে নিই' : 'OK, choose apps',
        onOk: () => setAppsOpen(true),
      });
      return;
    }
    const until = Date.now() + minutes * 60 * 1000;
    const v = { minutes, until };
    setInstantLock(v); setNow(new Date());
    try { localStorage.setItem('qgInstantLock', JSON.stringify(v)); } catch {}
    const bridge = (window as any).QirvoBridge;
    if (bridge?.lockNow) bridge.lockNow(minutes, apps.join(','));
    else bridge?.testLockNow?.(apps.join(','));
  };
  const cancelInstantLock = () => { setInstantLock(null); try { localStorage.removeItem('qgInstantLock'); } catch {} (window as any).QirvoBridge?.cancelLockNow?.(); };
  const renderInstantLock = () => {
    if (!instantLock || instantLock.until <= now.getTime()) {
      const mins = (settings as any).manualLockMinutes || 20;
      return (<button type="button" onClick={() => startInstantLock(mins)} className="qg-locknow-btn w-full cursor-pointer"><span className="qg-locknow-disc" aria-hidden="true"><img decoding="async" src="/icons/lock.png" alt="" className="qg-locknow-icon" /></span><span className="qg-locknow-label">{bn ? `লক করুন · ${bnDigits(mins)} মিনিট` : `Lock now · ${mins} min`}</span><span className="qg-locknow-shine" aria-hidden="true" /></button>);
    }
    const remain = Math.max(0, instantLock.until - now.getTime());
    const mm = Math.floor(remain / 60000); const ss = Math.floor((remain % 60000) / 1000);
    const unlock = new Date(instantLock.until);
    const n = (x: number) => bn ? bnDigits(x) : String(x);
    return (
      <div className="qg-lock-banner flex items-center justify-between gap-3 rounded-3xl px-4 py-3.5">
        <span className="flex items-center gap-3 min-w-0">
          <span className="qg-lock-badge shrink-0"><img decoding="async" src="/icons/lock.png" alt="" /></span>
          <span className="min-w-0">
            <span className="block font-extrabold leading-snug" style={{ color: 'var(--qg-text)' }}>{bn ? `${bnDigits(instantLock.minutes)} মিনিট অ্যাপটি লক করা হয়েছে` : `Apps locked for ${instantLock.minutes} minutes`}</span>
            <span className="block text-xs font-semibold" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'বাকি' : 'left'} {n(mm)}:{bn ? bnDigits(String(ss).padStart(2, '0')) : String(ss).padStart(2, '0')} · {bn ? 'খুলবে' : 'unlocks'} {unlock.toLocaleTimeString(bn ? 'bn-BD' : 'en-US', { hour: 'numeric', minute: '2-digit' })}</span>
          </span>
        </span>
      </div>
    );
  };
  const APP_COLORS: Record<string,string> = {'com.facebook.katana':'#1877f2','com.google.android.youtube':'#ff0000','com.zhiliaoapp.musically':'#111111','com.instagram.android':'#e1306c','org.telegram.messenger':'#229ed9','com.whatsapp':'#25d366','com.facebook.orca':'#0084ff'};
  const fmtUsage = (sec?: number) => { if (sec === undefined) return bn ? 'ব্যবহার জানতে Usage Access দিন' : 'Grant Usage Access'; const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),ss=sec%60; const n=(x:number)=>bn?bnDigits(x):String(x); return bn ? `${n(h)} ঘণ্টা ${n(m)} মিনিট ${n(ss)} সেকেন্ড` : `${h}h ${m}m ${ss}s`; };
  const deleteLimit = (pkg: string) => { const next = { ...((settings as any).dailyAppLimits || {}) }; delete next[pkg]; onUpdateSettings({ dailyAppLimits: next } as any); (window as any).QirvoBridge?.setDailyLimits(Object.entries(next).filter(([, v]) => (v as number) > 0).map(([k, v]) => `${k}:${v}`).join(',')); };
  const fmtDur = (totalMin: number) => {
    const h = Math.floor(totalMin / 60); const m = totalMin % 60;
    const num = (n: number) => bn ? bnDigits(n) : String(n);
    if (h > 0 && m > 0) return bn ? `${num(h)} ঘণ্টা ${num(m)} মিনিট` : `${h}h ${m}m`;
    if (h > 0) return bn ? `${num(h)} ঘণ্টা` : `${h}h`;
    return bn ? `${num(m)} মিনিট` : `${m}m`;
  };
  const refreshUsage = () => {
    try {
      const csv: string = (window as any).QirvoBridge?.getTodayUsageCsv?.(LIMIT_APPS.map(([pkg]) => pkg).join(',')) || '';
      const map: Record<string, number> = {};
      csv.split(',').forEach((part) => { const [k, v] = part.split(':'); if (k) map[k] = parseInt(v, 10) || 0; });
      if (Object.keys(map).length) setTodayUsage(map);
    } catch {}
  };
  useEffect(() => { if (subView === 'lock') refreshUsage(); }, [subView]);
  const openLimitPicker = (pkg: string, label: string) => {
    const cur = ((settings as any).dailyAppLimits || {})[pkg] || 0;
    setPickH(Math.min(10, Math.floor(cur / 60))); setPickM(cur % 60);
    setLimitPicker({ pkg, label }); refreshUsage();
  };
  const saveLimit = (totalMin: number) => {
    if (!limitPicker) return;
    const next = { ...((settings as any).dailyAppLimits || {}), [limitPicker.pkg]: totalMin };
    onUpdateSettings({ dailyAppLimits: next } as any);
    (window as any).QirvoBridge?.setDailyLimits(Object.entries(next).filter(([, v]) => (v as number) > 0).map(([k, v]) => `${k}:${v}`).join(','));
    setLimitPicker(null);
  };

  // Qibla state
  const [qiblaMode, setQiblaMode] = useState<'compass' | 'map'>('compass');
  const [deviceHeading, setDeviceHeading] = useState(0);

  // Dhikr state
  const [presetIdx, setPresetIdx] = useState(0);
  const [dhikrCount, setDhikrCount] = useState(0);
  const [dhikrVoice, setDhikrVoice] = useState(() => { try { return localStorage.getItem('qg-dhikr-voice') !== '0'; } catch { return true; } });
  const [dhikrTarget, setDhikrTarget] = useState(() => {
    const saved = Number(localStorage.getItem('qgDhikrTarget'));
    return saved >= 1 && saved <= 10000 ? saved : 33;
  });
  const [customTargetInput, setCustomTargetInput] = useState(() => {
    const saved = Number(localStorage.getItem('qgDhikrTarget'));
    return saved >= 1 && saved <= 10000 ? String(saved) : '33';
  });
  const [beadRipple, setBeadRipple] = useState(false);
  // Tap bursts: light sparks + rising +1 inside the dhikr orb (transform/opacity only)
  const [dhikrBursts, setDhikrBursts] = useState<{ id: number; big: boolean; presetId: string }[]>([]);
  const dhikrBurstSeq = React.useRef(0);

  // Fajr Alarm Challenge state
  const [alarmActive, setAlarmActive] = useState(false);
  const [mathA, setMathA] = useState(7);
  const [mathB, setMathB] = useState(8);
  const [challengeInput, setChallengeInput] = useState('');
  const [shakeCount, setShakeCount] = useState(0);
  const [challengeError, setChallengeError] = useState('');

  // 99 Names & Quiz state
  const [namesSearch, setNamesSearch] = useState('');
  const [namesMode, setNamesMode] = useState<'browse' | 'quiz'>('browse');
  const [playingAllNames, setPlayingAllNames] = useState(false);
  const playingAllRef = React.useRef(false);
  const [quizIdx, setQuizIdx] = useState(() => Math.floor(Math.random() * 99));
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizPoints, setQuizPoints] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizWrongCount, setQuizWrongCount] = useState(0);
  const [quizBurst, setQuizBurst] = useState(0);
  const [quizWrongBurst, setQuizWrongBurst] = useState(0);
  const [quizRound, setQuizRound] = useState(0);

  // Tick only where a per-second clock/countdown is actually visible.
  // Re-rendering this whole (very tall) view every second while scrolling
  // the lock page made low-end WebView drop tiles -> blank cream screen.
  const needsTick = subView === 'prayer' || (subView === 'lock' && !!instantLock && instantLock.until > Date.now());
  useEffect(() => {
    if (!needsTick) return;
    let lastScrollAt = 0;
    const onScroll = () => { lastScrollAt = Date.now(); };
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('touchmove', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });
    const id = window.setInterval(() => { if (!document.hidden && document.querySelector('.qg-worship')?.closest('[data-qg-active]')?.getAttribute('data-qg-active') === '1' && Date.now() - lastScrollAt > 1400) setNow(new Date()); }, 1000);
    return () => { window.clearInterval(id); document.removeEventListener('scroll', onScroll, true); window.removeEventListener('touchmove', onScroll); window.removeEventListener('wheel', onScroll); };
  }, [needsTick]);

  // Device compass listener for mobile
  useEffect(() => {
    if (subView !== 'qibla' || typeof window === 'undefined') return;
    let lastAt = 0; let lastDeg = -999;
    const push = (deg: number) => {
      const t = Date.now();
      if (t - lastAt < 140 || Math.abs(deg - lastDeg) < 1) return;
      lastAt = t; lastDeg = deg; setDeviceHeading(deg);
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number') push(webkitHeading);
      else if (typeof e.alpha === 'number') push((360 - e.alpha) % 360);
    };
    window.addEventListener('deviceorientation', onOrient, true);
    (window as any).__qgHeading = (deg: number) => push(deg);
    (window as any).QirvoBridge?.startCompass?.();
    return () => { window.removeEventListener('deviceorientation', onOrient, true); delete (window as any).__qgHeading; };
  }, [subView]);

  const activeCity = CITY_PRESETS.find((c) => c.id === settings.cityId) || CITY_PRESETS[0];
  const lat = settings.customLat ?? activeCity.lat;
  const lng = settings.customLng ?? activeCity.lng;
  const tzOffset = settings.customLat !== null ? -new Date().getTimezoneOffset() / 60 : activeCity.timezoneOffset;
  const locationLabel = settings.customCityName || (settings.language === 'bn' ? activeCity.bnLabel || `${activeCity.name}, ${activeCity.country}` : `${activeCity.name}, ${activeCity.country}`);

  const prayerTimes = useMemo(
    () => calculatePrayerTimes(now, lat, lng, tzOffset, settings.calcMethod, settings.asrSchool),
    [now.toDateString(), lat, lng, tzOffset, settings.calcMethod, settings.asrSchool]
  );

  const nowDecimal = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const nextPrayer = getNextPrayer(prayerTimes, nowDecimal);

  const qiblaBearing = useMemo(() => calculateQiblaBearing(lat, lng), [lat, lng]);
  const kaabaKm = useMemo(() => calculateDistanceToKaabaKm(lat, lng), [lat, lng]);
  const greatCircle = useMemo(() => getGreatCirclePoints(lat, lng, 32), [lat, lng]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(settings.language === 'bn' ? 'অবস্থান পাওয়া যাচ্ছে না। শহর বেছে নিন।' : 'Geolocation unavailable. Select a city manually.');
      return;
    }
    setGpsStatus(settings.language === 'bn' ? 'অবস্থান খুঁজছি…' : 'Locating…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateSettings({
          customLat: pos.coords.latitude,
          customLng: pos.coords.longitude,
          customCityName: settings.language === 'bn' ? 'আপনার অবস্থান' : `GPS (${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°)`,
        });
        setGpsStatus(settings.language === 'bn' ? 'অবস্থান অনুযায়ী নামাজের সময় বদলে গেছে।' : 'Location updated for prayer times & Qibla.');
        fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=${settings.language === 'bn' ? 'bn' : 'en'}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            const place = [j?.city || j?.locality, j?.countryName].filter(Boolean).join(', ');
            const cc = (j?.countryCode || '').toUpperCase();
            const methodByCountry: Record<string, string> = { BD: 'Karachi', PK: 'Karachi', IN: 'Karachi', AF: 'Karachi', SA: 'Makkah', EG: 'Egypt', ID: 'Singapore', MY: 'Singapore', SG: 'Singapore', BN: 'Singapore', US: 'ISNA', CA: 'ISNA', IR: 'Tehran' };
            onUpdateSettings({ ...(place ? { customCityName: place } : {}), ...(cc ? { countryCode: cc, calcMethod: (methodByCountry[cc] || 'MWL') as CalcMethodId, asrSchool: (['BD','PK','IN','AF','TR'].includes(cc) ? 'hanafi' : 'shafi') as AsrSchool } : {}) } as any);
          })
          .catch(() => {});
      },
      () => setGpsStatus(settings.language === 'bn' ? 'অবস্থানের অনুমতি পাওয়া যায়নি। বেছে নেওয়া শহরই থাকছে।' : 'Location access denied. Using manual city preset.')
    );
  };


  const playNameAudio = (n: (typeof NAMES_OF_ALLAH)[number]) => {
    if (playingAllRef.current) stopAllNames();
    if (playingName === n.number && namesAudioRef.current) {
      namesAudioRef.current.pause();
      setPlayingName(null);
      return;
    }
    if (namesAudioRef.current) namesAudioRef.current.pause();
    if (namesStopTimer.current) window.clearTimeout(namesStopTimer.current);
    const a = new Audio(`/audio/names/name-${String(n.number).padStart(2, '0')}.mp3`);
    namesAudioRef.current = a;
    a.play().then(() => setPlayingName(n.number)).catch(() => { setPlayingName(null); speakArabic(n.arabic, 0.8, (settings as any).ttsVoice === 'female'); });
    a.onended = () => setPlayingName(null);
  };

  // During "listen all", highlight follows and page scrolls to current name.
  useEffect(() => {
    if (!playingAllNames || !playingName) return;
    const el = document.getElementById(`name-card-${playingName}`);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top >= 90 && rect.bottom <= window.innerHeight - 120) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [playingAllNames, playingName]);

  const stopAllNames = () => {
    playingAllRef.current = false; setPlayingAllNames(false);
    if (namesAudioRef.current) {
      namesAudioRef.current.ontimeupdate = null;
      namesAudioRef.current.onended = null;
      namesAudioRef.current.pause();
    }
    setPlayingName(null);
  };
  const playAllNames = () => {
    if (playingAllRef.current) { stopAllNames(); return; }
    if (namesAudioRef.current) namesAudioRef.current.pause();
    // ONE continuous bundled file for all 99 names: no per-clip switching,
    // so playback can never stutter between names (offline OK).
    // Highlight + auto-scroll follow NAMES_AUDIO_STARTS timestamps.
    const a = new Audio('/audio/names99.mp3');
    a.preload = 'auto';
    namesAudioRef.current = a;
    playingAllRef.current = true; setPlayingAllNames(true); setPlayingName(1);
    let current = 1;
    a.ontimeupdate = () => {
      if (!playingAllRef.current) return;
      const t = a.currentTime;
      let idx = 0;
      while (idx < NAMES_AUDIO_STARTS.length - 1 && NAMES_AUDIO_STARTS[idx + 1] <= t) idx++;
      const num = idx + 1;
      if (num !== current) { current = num; setPlayingName(num); }
    };
    a.onended = () => stopAllNames();
    a.onerror = () => stopAllNames();
    a.play().catch(() => stopAllNames());
  };

  const handleDhikrTap = () => {
    const preset = DHIKR_PRESETS[presetIdx];
    const target = preset.fixedTarget ?? dhikrTarget;
    const next = dhikrCount + 1;
    const hitTarget = next >= target;
    playBeadTuk(hitTarget); // sound only — no vibration on dhikr tap (Sheikh's order)
    // Sheikh 2026-12-22: his ElevenLabs voice, 3 emotions cycling 1-2-3-1...
    try {
      const voiceKey: Record<string, string> = { subhan: 'subhanallah', alhamd: 'alhamdulillah', akbar: 'allahu-akbar', astagh: 'astaghfirullah', tahlil: 'la-ilaha-illallah', durood: 'sallallahu' };
      const variant = (dhikrCount % 3) + 1;
      if (!dhikrVoice) throw new Error('voice off');
      const va = new Audio(`/audio/dhikr-${voiceKey[preset.id]}-${variant}.mp3`);
      va.play().catch(() => {});
    } catch {}
    setBeadRipple(true);
    window.setTimeout(() => setBeadRipple(false), 180);
    const burstId = ++dhikrBurstSeq.current;
    setDhikrBursts((b) => [...b.slice(-3), { id: burstId, big: hitTarget, presetId: preset.id }]);
    window.setTimeout(() => setDhikrBursts((b) => b.filter((x) => x.id !== burstId)), hitTarget ? 1400 : 950);

    if (hitTarget) {
      playQuizSound(true);
      onAddDhikrHistory({
        label: preset.label,
        arabic: preset.arabic,
        count: target,
        target,
      });
      setDhikrCount(0);
      // Auto-sequence: SubhanAllah -> Alhamdulillah -> Allahu Akbar ->
      // Astaghfirullah -> La ilaha illallah -> Sallallahu Alaihi Wasallam (x100) -> back to start
      setPresetIdx((presetIdx + 1) % DHIKR_PRESETS.length);
    } else {
      setDhikrCount(next);
    }
  };

  const startWakeChallenge = () => {
    setMathA(Math.floor(Math.random() * 8) + 4);
    setMathB(Math.floor(Math.random() * 8) + 3);
    setChallengeInput('');
    setShakeCount(0);
    setChallengeError('');
    setAlarmActive(true);
    startAlarmTone(settings.adhanSound);
  };

  // Back button on the wake-challenge overlay (Sheikh 2026-12-21):
  // leave the test challenge and return to the Fajr Alarm page.
  const closeWakeChallenge = () => {
    stopAlarmTone();
    setAlarmActive(false);
    setChallengeInput('');
    setChallengeError('');
    setShakeCount(0);
  };

  const dismissWakeChallenge = () => {
    if (settings.fajrChallenge === 'math') {
      if (Number(challengeInput.trim()) !== mathA + mathB) {
        setChallengeError(settings.language === 'bn' ? `ভুল হয়েছে। ${bnDigits(mathA)} + ${bnDigits(mathB)} = কত?` : `Incorrect. Please solve ${mathA} + ${mathB}.`);
        return;
      }
    } else if (settings.fajrChallenge === 'phrase') {
      if (challengeInput.trim().toLowerCase() !== 'alhamdulillah') {
        setChallengeError(settings.language === 'bn' ? 'বন্ধ করতে "Alhamdulillah" লিখুন।' : 'Please type "Alhamdulillah" to dismiss.');
        return;
      }
    } else if (settings.fajrChallenge === 'shake' && shakeCount < 5) {
      setChallengeError(settings.language === 'bn' ? `আরও ${bnDigits(5 - shakeCount)} বার ট্যাপ করুন।` : `Tap shake ${5 - shakeCount} more times.`);
      return;
    }
    stopAlarmTone();
    setAlarmActive(false);
    onRecordFajrWake();
    triggerHaptic([30, 50, 30]);
  };

  const dailyNameIdx = useMemo(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
    );
    return dayOfYear % NAMES_OF_ALLAH.length;
  }, []);

  const filteredNames = useMemo(() => {
    const q = namesSearch.trim().toLowerCase();
    if (!q) return NAMES_OF_ALLAH;
    return NAMES_OF_ALLAH.filter(
      (n) =>
        n.transliteration.toLowerCase().includes(q) ||
        n.meaningEn.toLowerCase().includes(q) ||
        n.meaningBn.includes(namesSearch.trim()) ||
        n.arabic.includes(namesSearch.trim())
    );
  }, [namesSearch]);

  const quizOptions = useMemo(() => {
    const correct = NAMES_OF_ALLAH[quizIdx];
    const pool = NAMES_OF_ALLAH.filter((_, i) => i !== quizIdx);
    const distractors: typeof NAMES_OF_ALLAH = [];
    for (let i = 0; i < 3; i++) {
      const pick = pool[(quizIdx * 7 + i * 19 + 5) % pool.length];
      if (!distractors.some((d) => d.number === pick.number)) distractors.push(pick);
    }
    return [correct, ...distractors].sort((a, b) => a.number - b.number);
  }, [quizIdx]);

  const subTabs: Array<{ id: WorshipSubView; label: string }> = [
    { id: 'prayer', label: '🕌 ' + strings.prayerTimes },
    { id: 'lock', label: '🔒 ' + (settings.language === 'bn' ? 'নামাজ লক' : 'Prayer Lock') },
    { id: 'fajr', label: '🌅 ' + strings.fajrAlarm },
    { id: 'qibla', label: '🧭 ' + strings.qibla },
    { id: 'dhikr', label: '📿 ' + strings.dhikrCounter },
    { id: 'names', label: '✨ ' + strings.namesOfAllah },
  ];

  // Map projection helper (-180..180, -65..80 -> SVG 600x300)
  const projX = (lon: number) => ((lon + 180) / 360) * 600;
  const projY = (la: number) => ((90 - la) / 180) * 300; // matches bundled NASA Blue Marble equirectangular image
  const arcPath = greatCircle
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${projX(p.lng).toFixed(1)} ${projY(p.lat).toFixed(1)}`)
    .join(' ');
  // Real satellite map view: zoom to the user<->Makkah region (like Google
  // Maps) instead of a tiny whole-world cartoon; image is bundled offline.
  const mapPts = [...greatCircle, { lat, lng }, { lat: KAABA_LAT, lng: KAABA_LNG }];
  const mapMinX = Math.min(...mapPts.map((pt) => projX(pt.lng)));
  const mapMaxX = Math.max(...mapPts.map((pt) => projX(pt.lng)));
  const mapMinY = Math.min(...mapPts.map((pt) => projY(pt.lat)));
  const mapMaxY = Math.max(...mapPts.map((pt) => projY(pt.lat)));
  const mapW = Math.min(600, Math.max(175, (mapMaxX - mapMinX) * 1.65, (mapMaxY - mapMinY) * 3.3));
  const mapH = mapW / 2;
  const mapCx = (mapMinX + mapMaxX) / 2;
  const mapCy = (mapMinY + mapMaxY) / 2;
  const mapX = Math.max(0, Math.min(600 - mapW, mapCx - mapW / 2));
  const mapY = Math.max(0, Math.min(300 - mapH, mapCy - mapH / 2));
  const mapFs = mapW * 0.03; // label size in viewBox units (~11px on phone)
  const mapUnit = mapW / 600;

  const currentPreset = DHIKR_PRESETS[presetIdx];
  const effectiveTarget = currentPreset.fixedTarget ?? dhikrTarget;
  const progressRatio = Math.min(1, dhikrCount / Math.max(1, effectiveTarget));
  const ringRadius = 112;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <div className="qg-worship qg-enter space-y-6 pb-20">
      <QgDialog data={qgDialog} onClose={() => setQgDialog(null)} />
      {/* Segmented Worship Navigation */}
      <div
        className="qg-tabbar flex items-center gap-1 p-1 rounded-xl border overflow-x-auto"
        style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}
      >
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { document.getElementById('qg-scroll')?.scrollTo(0, 0); onChangeSubView(t.id); }}
            className={`qg-tab flex-1 min-w-fit px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer${subView === t.id ? " qg-tab-active" : ""}`}
            style={{
              backgroundColor: subView === t.id ? 'var(--qg-gold-soft)' : 'transparent',
              color: subView === t.id ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ================= PRAYER TIMES ================= */}
      {subView === 'prayer' && (
        <div className="qg-enter grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Hero Countdown Card */}
          <div
            className="lg:col-span-5 rounded-3xl p-6 sm:p-7 border flex flex-col justify-between qg-mushaf-surface"
            style={{ borderColor: 'var(--qg-border-strong)' }}
          >
            <div>
              <span className="text-xs font-medium" style={{ color: 'var(--qg-glow)' }}>
                {strings.nextPrayer} · {locationLabel}
              </span>
              <div className="flex items-center gap-3 mt-3">
                <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border whitespace-nowrap"
                  style={{ borderColor: 'var(--qg-border-strong)', background: 'linear-gradient(135deg, rgba(94,242,165,0.14), rgba(216,178,104,0.14))', boxShadow: '0 0 16px rgba(94,242,165,0.18)' }}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: '#5ef2a5', boxShadow: '0 0 10px #5ef2a5', animation: 'qgPulseSoft 1.6s ease-in-out infinite' }} />
                  <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--qg-text-muted)' }}>
                    {settings.language === 'bn' ? 'এখন সময়' : 'Current time'}
                  </span>
                  <span className="font-mono-num text-lg font-bold tracking-wide whitespace-nowrap" style={{ color: 'var(--qg-glow)', textShadow: '0 0 14px rgba(94,242,165,0.45)' }}>
                    {(() => { const h12 = now.getHours() % 12 || 12; const mm = String(now.getMinutes()).padStart(2, '0'); const ss = String(now.getSeconds()).padStart(2, '0'); return `${h12}:${mm}:${ss} ${now.getHours() >= 12 ? 'PM' : 'AM'}`; })()}
                  </span>
                </span>
                <span className="text-[11px]" style={{ color: 'var(--qg-text-subtle)' }}>
                  {Intl.DateTimeFormat().resolvedOptions().timeZone?.replace(/_/g, ' ')}
                </span>
              </div>
              <h2 className="mt-2 font-display text-4xl font-semibold capitalize" style={{ color: 'var(--qg-text)' }}>
                {strings[nextPrayer.name]}
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--qg-gold)' }}>
                {formatPrayerHour(nextPrayer.timeHours, settings.use24Hour, settings.language)}
                {nextPrayer.isTomorrow ? (settings.language === 'bn' ? ' (আগামীকাল)' : ' (Tomorrow)') : ''}
              </p>
            </div>
            <div className="mt-8">
              <p className="text-xs font-bold mb-1" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? `ওয়াক্ত শুরু হতে বাকি আর ${bnDigits(Math.floor(nextPrayer.secondsRemaining/3600))} ঘণ্টা ${bnDigits(Math.floor((nextPrayer.secondsRemaining%3600)/60))} মিনিট` : `Waqt starts in ${Math.floor(nextPrayer.secondsRemaining/3600)}h ${Math.floor((nextPrayer.secondsRemaining%3600)/60)}m`}</p>
              <div
                className="font-mono-num text-4xl sm:text-5xl font-semibold tracking-tight"
                style={{ color: 'var(--qg-glow)', textShadow: '0 0 22px rgba(94,242,165,0.28)' }}
              >
                {nextPrayer.formattedCountdown}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer"
                  style={{ borderColor: 'var(--qg-border-strong)', color: 'var(--qg-text)' }}
                >
                  <LocateFixed className="w-3.5 h-3.5" style={{ color: 'var(--qg-glow)' }} />
                  {settings.language === 'bn' ? 'GPS ব্যবহার' : 'Use GPS'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleAdhan(() => playAdhanChime(settings.adhanSound))}
                  className="qg-adhan-btn min-h-[44px] pl-1.5 pr-4 text-xs font-bold flex items-center gap-2.5 cursor-pointer"
                  style={{ color: 'var(--qg-text)' }}
                >
                  <span className="qg-adhan-disc">{adhanPlaying ? <Pause className="w-[18px] h-[18px]" fill="currentColor" strokeWidth={0} /> : <Play className="w-[18px] h-[18px] ml-0.5" fill="currentColor" strokeWidth={0} />}</span>
                  {adhanPlaying ? (settings.language === 'bn' ? 'আযান বন্ধ করুন' : 'Stop Adhan') : (settings.language === 'bn' ? 'আযান শুনুন' : 'Preview Adhan')}
                </button>
              </div>
              {gpsStatus && (
                <p className="mt-2 text-xs" style={{ color: 'var(--qg-text-muted)' }}>
                  {gpsStatus}
                </p>
              )}
            </div>
          </div>

          {/* Schedule & Controls */}
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold px-1" style={{ color: 'var(--qg-gold)' }}>
              {settings.language === 'bn' ? '⏰ ওয়াক্ত ও জামাতের সময় (এলাকা অনুযায়ী অটো)' : '⏰ Waqt & Jamaat times (auto by location)'}
            </p>
            <div
              className="qg-prayer-list rounded-3xl border overflow-hidden divide-y"
              style={{
                backgroundColor: 'var(--qg-bg-elevated)',
                borderColor: 'var(--qg-border)',
              }}
            >
              {(() => { const jamaat = jamaatHoursFor(settings, [prayerTimes.fajr, prayerTimes.dhuhr, prayerTimes.asr, prayerTimes.maghrib, prayerTimes.isha]); return (['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((p) => {
                const isNext = nextPrayer.name === p;
                const toggleAllowed = p !== 'sunrise';
                const enabled = toggleAllowed ? settings.prayerAdhan[p] : false;
                return (
                  <div
                    key={p}
                    className={`qg-prayer-row flex items-center justify-between px-5 py-4 ${isNext ? 'qg-prayer-next' : ''}`}
                    style={{
                      backgroundColor: isNext ? 'var(--qg-glow-soft)' : 'transparent',
                      borderColor: 'var(--qg-border)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="qg-prayer-disc" aria-hidden="true">{{ fajr: '🌅', sunrise: '☀️', dhuhr: '🌤️', asr: '🌇', maghrib: '🌆', isha: '🌙' }[p]}</span>
                      <span className="text-base font-extrabold capitalize" style={{ color: isNext ? 'var(--qg-glow)' : 'var(--qg-text)' }}>
                        {strings[p]}
                      </span>
                      {isNext && (
                        <span className="text-[11px] font-medium" style={{ color: 'var(--qg-glow)' }}>
                          · {settings.language === 'bn' ? 'পরবর্তী' : 'Next'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-right leading-tight">
                        <span className="block text-[10px] font-bold" style={{ color: 'var(--qg-text-subtle)' }}>{settings.language === 'bn' ? 'ওয়াক্ত' : 'Waqt'}</span>
                        <span className="font-mono-num text-sm font-semibold block" style={{ color: 'var(--qg-text)' }}>
                          {formatPrayerHour(prayerTimes[p], settings.use24Hour, settings.language)}
                        </span>
                        {p !== 'sunrise' && (
                          <>
                            <span className="block text-[10px] font-bold mt-1" style={{ color: 'var(--qg-gold)' }}>{settings.language === 'bn' ? 'জামাত' : 'Jamaat'}</span>
                            <span className="font-mono-num text-sm font-bold block" style={{ color: 'var(--qg-gold)' }}>
                              {formatPrayerHour(jamaat[p], settings.use24Hour, settings.language)}
                            </span>
                          </>
                        )}
                      </span>
                      {toggleAllowed && (
                        <button
                          type="button"
                          aria-label={settings.language === 'bn' ? `${strings[p]} আযানের ঘণ্টা চালু/বন্ধ` : `Toggle Adhan reminder for ${p}`}
                          onClick={() =>
                            onUpdateSettings({
                              prayerAdhan: { ...settings.prayerAdhan, [p]: !enabled },
                            })
                          }
                          className="qg-prayer-bell w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer"
                          style={{
                            borderColor: enabled ? 'var(--qg-gold)' : 'var(--qg-border)',
                            color: enabled ? 'var(--qg-gold)' : 'var(--qg-text-subtle)',
                            backgroundColor: enabled ? 'var(--qg-gold-soft)' : 'transparent',
                          }}
                        >
                          {enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              }); })()}
            </div>
            <p className="text-[11px] px-1" style={{ color: 'var(--qg-text-muted)' }}>
              {settings.language === 'bn' ? 'জামাতের সময় আপনার এলাকা/দেশ অনুযায়ী হিসাব করা — ঋতু বদলালে অ্যাপ নিজেই বদলে নেবে। নিজের মসজিদে ২-১ মিনিট এদিক-ওদিক হতে পারে।' : 'Jamaat times are estimated for your area/country and shift automatically with the season. Your mosque may differ by a few minutes.'}
            </p>

            {/* Calculation Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl p-3.5 border block space-y-1.5" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
                <span className="text-[11px] block" style={{ color: 'var(--qg-text-subtle)' }}>{settings.language === 'bn' ? 'শহর' : 'City'}</span>
                <QgSelect
                  title={settings.language === 'bn' ? 'শহর (GPS অটো)' : 'City (GPS auto)'}
                  value={settings.customLat !== null ? 'gps-auto' : settings.cityId}
                  onChange={(v) => { if (v === 'gps-auto') { handleUseGps(); } else { onUpdateSettings({ cityId: v, customLat: null, customLng: null, customCityName: null }); } }}
                  options={[...(settings.customLat !== null ? [{ value: 'gps-auto', icon: '📍', label: settings.customCityName || (settings.language === 'bn' ? 'আপনার অবস্থান (GPS অটো)' : 'Your location (GPS auto)') }] : []), ...CITY_PRESETS.map((c) => ({
                    value: c.id,
                    icon: CITY_FLAGS[c.id] || '🌐',
                    label: settings.language === 'bn' ? (c.bnLabel || `${c.name}, ${c.country}`) : `${c.name}, ${c.country}`,
                  }))]}
                />
              </div>

              <div className="rounded-2xl p-3.5 border block space-y-1.5" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
                <span className="text-[11px] block" style={{ color: 'var(--qg-text-subtle)' }}>{settings.language === 'bn' ? 'হিসাবের পদ্ধতি' : 'Calculation Method'}</span>
                <QgSelect
                  title={settings.language === 'bn' ? 'হিসাবের পদ্ধতি' : 'Calculation Method'}
                  value={settings.calcMethod}
                  onChange={(v) => onUpdateSettings({ calcMethod: v as CalcMethodId })}
                  options={Object.values(CALC_METHODS).map((m) => ({
                    value: m.id,
                    icon: METHOD_FLAGS[m.id] || '🌐',
                    label: settings.language === 'bn' ? ({MWL:'মুসলিম ওয়ার্ল্ড লীগ',ISNA:'ইসনা (উত্তর আমেরিকা)',Egypt:'মিসরীয় কর্তৃপক্ষ',Makkah:'উম্মুল কুরা (মক্কা)',Karachi:'ইসলামি বিজ্ঞান বিশ্ববিদ্যালয় (করাচি)',Tehran:'তেহরান',Singapore:'মুইস (সিঙ্গাপুর)'} as Record<string,string>)[m.id] || m.name : m.name,
                  }))}
                />
              </div>

              <div className="rounded-2xl p-3.5 border block space-y-1.5" style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)' }}>
                <span className="text-[11px] block" style={{ color: 'var(--qg-text-subtle)' }}>{settings.language === 'bn' ? 'আসরের মাজহাব / আযান' : 'Asr School / Adhan'}</span>
                <div className="flex items-center gap-2">
                  <div className="w-1/2 min-w-0">
                    <QgSelect
                      title={settings.language === 'bn' ? 'আসরের মাজহাব' : 'Asr School'}
                      ariaLabel={settings.language === 'bn' ? 'আসরের মাজহাব' : 'Asr school'}
                      value={settings.asrSchool}
                      onChange={(v) => onUpdateSettings({ asrSchool: v as AsrSchool })}
                      options={[
                        { value: 'hanafi', img: '/icons/hanafi.svg', label: settings.language === 'bn' ? 'হানাফি' : 'Hanafi' },
                        { value: 'shafi', img: '/icons/shafi.svg', label: settings.language === 'bn' ? 'শাফেয়ি' : 'Shafi' },
                      ]}
                    />
                  </div>
                  <div className="w-1/2 min-w-0">
                    <QgSelect
                      gold
                      title={settings.language === 'bn' ? 'আযানের শব্দ' : 'Adhan Sound'}
                      ariaLabel={settings.language === 'bn' ? 'আযানের শব্দ' : 'Adhan sound'}
                      value={settings.adhanSound}
                      onChange={(v) => onUpdateSettings({ adhanSound: v as AdhanSoundId })}
                      options={[
                        { value: 'makkah', img: '/icons/makkah.svg', label: settings.language === 'bn' ? 'মক্কা' : 'Makkah' },
                        { value: 'madinah', img: '/icons/madinah.svg', label: settings.language === 'bn' ? 'মদিনা' : 'Madinah' },
                        { value: 'aqsa', img: '/icons/aqsa.svg', label: settings.language === 'bn' ? 'আল-আকসা' : 'Al-Aqsa' },
                        { value: 'soft-bell', img: '/icons/chime.svg', label: settings.language === 'bn' ? 'নরম ঘণ্টা' : 'Soft Chime' },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}


      {subView === 'lock' && (
        <div className="qg-lock-page rounded-3xl p-6 border space-y-5" style={{ borderColor: 'var(--qg-border-strong)', backgroundColor: 'var(--qg-mushaf-bg)' }}>
          <div className="text-center space-y-2">
            <img decoding="async" src="/icons/lock.png" alt="QirvoGlow" className="mx-auto w-20 h-20 rounded-[22px]" style={{ objectFit: 'cover', boxShadow: '0 12px 28px rgba(4,40,28,.30), 0 0 0 1px rgba(216,178,104,.65), inset 0 1px 0 rgba(255,255,255,.6)' }} />
            <h2 className="text-2xl font-bold" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'মনোযোগ দিয়ে নামাজ পড়ুন' : 'Pray with full focus'}</h2>
            <p className="text-sm" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'নামাজের সময় হলে সব সোশ্যাল মিডিয়া অ্যাপ — Facebook, YouTube, TikTok, Instagram, WhatsApp, Messenger, Telegramসহ সব — ২০ মিনিট বন্ধ থাকবে।' : 'At prayer time ALL social media apps — Facebook, YouTube, TikTok, Instagram, WhatsApp, Messenger, Telegram and more — stay blocked for 20 minutes.'}</p>
          </div>
          <label className={`qg-enable-lock-row qg-premium-toggle-row ${!!(settings as any).prayerLockEnabled ? 'is-on' : 'is-off'} flex items-center gap-3.5 rounded-[26px] border p-4 cursor-pointer`}>
            <span className="qg-enable-lock-icon shrink-0"><img decoding="async" src="/icons/lock.png" alt="" /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[17px] font-extrabold leading-snug" style={{ color: 'var(--qg-text)' }}>{lui.enable}</span>
              <span className="block text-xs mt-0.5 leading-snug" style={{ color: 'var(--qg-text-muted)' }}>{lui.enableSub}</span>
            </span>
            <span className="qg-toggle-controls shrink-0">
              <span className="qg-enable-lock-state">{!!(settings as any).prayerLockEnabled ? lui.on : lui.off}</span>
              <input type="checkbox" className="qg-premium-switch" checked={!!(settings as any).prayerLockEnabled}
              onChange={(e) => { onUpdateSettings({ prayerLockEnabled: e.target.checked } as any); (window as any).QirvoBridge?.setPrayerLock(e.target.checked, 20, lockOffsetsCsv(settings as any, undefined, [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha]), ((settings as any).prayerLockApps || []).join(','), [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha].join(',')); }} />
            </span>
          </label>
          {(() => {
            const timesArr = [prayerTimes.fajr, prayerTimes.dhuhr, prayerTimes.asr, prayerTimes.maghrib, prayerTimes.isha];
            const autoJ = jamaatHoursFor({ ...(settings as any), customJamaat: {}, jamaatMode: 'auto' }, timesArr);
            const mine = rawCustomJamaatMinutes(settings as any);
            const jMode = jamaatModeOf(settings as any);
            const pushAll = (next: Record<string, string>, mode?: string) => {
              const m = mode || jMode;
              onUpdateSettings({ customJamaat: next, jamaatMode: m } as any);
              const merged = { ...(settings as any), customJamaat: next, jamaatMode: m };
              try { (window as any).QirvoBridge?.setCustomJamaat?.(customJamaatCsv(merged)); } catch {}
              try { (window as any).QirvoBridge?.setPrayerLock(!!(settings as any).prayerLockEnabled, 20, lockOffsetsCsv(merged, undefined, timesArr), ((settings as any).prayerLockApps || []).join(','), timesArr.join(',')); } catch {}
            };
            const pad2 = (n: number) => String(n).padStart(2, '0');
            const hhmm = (mins: number) => `${pad2(Math.floor(mins / 60) % 24)}:${pad2(mins % 60)}`;
            const anyMine = Object.values(mine).some((v) => v != null);
            const rowIcons = [Sunrise, Sun, CloudSun, Sunset, MoonStar];
            const shownFor = (key: string, i: number) => (jMode === 'mine' && mine[key] != null) ? (mine[key] as number) : Math.round(autoJ[key as keyof typeof autoJ] * 60);
            return (
              <div className={`qg-jamaat-card rounded-[26px] border ${jamaatOpen ? 'is-open' : ''}`}>
                <button type="button" className="qg-jamaat-head w-full cursor-pointer" aria-expanded={jamaatOpen} onClick={() => setJamaatOpen(!jamaatOpen)}>
                  <span className="qg-jamaat-medallion shrink-0"><img decoding="async" src="/icons/prayer.png" alt="" /></span>
                  <span className="flex-1 min-w-0 text-left">
                    <span className="block text-[16px] font-extrabold leading-snug" style={{ color: 'var(--qg-text)' }}>{jui.title.replace(/^🕌\s*/, '')}</span>
                    <span className="qg-jamaat-summary">
                      {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((key, i) => (
                        <span key={key} className={`qg-jamaat-chip ${jMode === 'mine' && mine[key] != null ? 'is-mine' : ''}`}>{strings[key]} {formatPrayerHour(shownFor(key, i) / 60, settings.use24Hour, settings.language)}</span>
                      ))}
                    </span>
                  </span>
                  <span className={`qg-jamaat-chev shrink-0 ${jamaatOpen ? 'is-open' : ''}`}><ChevronDown size={20} strokeWidth={2.8} /></span>
                </button>
                {jamaatOpen && (
                <div className="qg-jamaat-body">
                  <p className="text-xs leading-snug" style={{ color: 'var(--qg-text-muted)' }}>{jui.sub}</p>
                  <div className="qg-jamaat-modes" role="radiogroup">
                    <button type="button" role="radio" aria-checked={jMode === 'auto'} className={`qg-jamaat-mode cursor-pointer ${jMode === 'auto' ? 'is-active' : ''}`} onClick={() => pushAll({ ...((settings as any).customJamaat || {}) }, 'auto')}>
                      <span className="qg-jamaat-mode-title">{jui.modeAuto}</span>
                      <span className="qg-jamaat-mode-sub">{jui.modeAutoSub}</span>
                    </button>
                    <button type="button" role="radio" aria-checked={jMode === 'mine'} className={`qg-jamaat-mode cursor-pointer ${jMode === 'mine' ? 'is-active' : ''}`} onClick={() => pushAll({ ...((settings as any).customJamaat || {}) }, 'mine')}>
                      <span className="qg-jamaat-mode-title">{jui.modeMine}</span>
                      <span className="qg-jamaat-mode-sub">{jui.modeMineSub}</span>
                    </button>
                  </div>
                  <p className="qg-jamaat-explain">{jui.explain}</p>
                {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((key, i) => {
                  const isMine = mine[key] != null;
                  const shownMins = shownFor(key, i);
                  const RowIcon = rowIcons[i];
                  return (
                    <div key={key} className="qg-jamaat-row">
                      <span className="qg-jamaat-rowicon shrink-0"><RowIcon size={20} strokeWidth={2.3} /></span>
                      <span className="qg-jamaat-names">
                        <span className="qg-jamaat-name" style={{ color: 'var(--qg-text)' }}>{strings[key]}</span>
                        <span className="qg-jamaat-waqt" style={{ color: 'var(--qg-text-muted)' }}>{jui.waqt} {formatPrayerHour(timesArr[i], settings.use24Hour, settings.language)}</span>
                      </span>
                      <span className="qg-jamaat-right">
                        <span className="qg-jamaat-timerow">
                          <QgTimePicker
                            className="qg-jamaat-time"
                            value={hhmm(shownMins)}
                            bn={bn}
                            label={`${strings[key]} · ${jui.jamaat}`}
                            cancelLabel={jui.cancel}
                            saveLabel={jui.save}
                            onChange={(v) => {
                              const [h, m] = v.split(':').map((x) => parseInt(x, 10) || 0);
                              if (h * 60 + m < Math.round(timesArr[i] * 60)) { setJamaatWarn(key); return; }
                              setJamaatWarn(null);
                              pushAll({ ...((settings as any).customJamaat || {}), [key]: v }, 'mine');
                            }}
                          />
                          {isMine && jMode === 'mine' && (
                            <button type="button" aria-label={`${strings[key]} ${jui.reset}`} className="qg-jamaat-reset shrink-0 cursor-pointer"
                              onClick={() => { const next = { ...((settings as any).customJamaat || {}) }; delete next[key]; setJamaatWarn(null); pushAll(next); }}>
                              ↺
                            </button>
                          )}
                        </span>
                        <span className={`qg-jamaat-badge ${jMode === 'mine' && isMine ? 'is-mine' : ''}`}>{jMode === 'mine' && isMine ? jui.badgeMine : jui.badgeAuto}</span>
                      </span>
                    </div>
                  );
                })}
                {jamaatWarn && <p className="text-xs font-bold" style={{ color: '#ef4444' }}>⚠️ {jui.warn}</p>}
                {anyMine && (
                  <button type="button" className="qg-jamaat-resetall w-full cursor-pointer" onClick={() => { setJamaatWarn(null); pushAll({}, 'auto'); }}>
                    ↺ {jui.resetAll}
                  </button>
                )}
                </div>
                )}
              </div>
            );
          })()}
          <div className="space-y-2">
            <p className="text-sm font-bold" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'প্রতিটা ওয়াক্তের কত মিনিট পর লক শুরু হবে (বাংলাদেশে জামাতের ৫ মিনিট আগে অটো, ঋতু অনুযায়ী নিজে বদলায়)' : 'Lock start after each waqt (BD: auto 5 min before jamaat, season-aware)'}</p>
            {([['fajr','ফজর','Fajr'],['dhuhr','যোহর','Dhuhr'],['asr','আসর','Asr'],['maghrib','মাগরিব','Maghrib'],['isha','এশা','Isha']] as const).map(([key,bn,en]) => {
              const cur = effectiveLockOffsets(settings as any)[key];
              const isOpen = openOffset === key;
              const curLabel = settings.language === 'bn' ? (cur===0 ? 'সাথে সাথে' : `${bnDigits(cur)} মিনিট পর`) : (cur===0 ? 'Immediately' : `+${cur} min`);
              return (
                <div key={key} className="rounded-3xl border overflow-hidden" style={{ borderColor: isOpen ? 'var(--qg-gold)' : 'var(--qg-border)', backgroundColor: 'var(--qg-bg-elevated)' }}>
                  <button type="button" onClick={() => setOpenOffset(isOpen ? null : key)} className="qg-app-selector w-full flex items-center gap-3 px-4 py-3 cursor-pointer text-left" style={{ border: 'none' }}>
                    <img decoding="async" src="/icons/prayer.png" alt="" className="w-11 h-11 rounded-2xl shrink-0" style={{ objectFit: 'cover', boxShadow: '0 6px 16px rgba(4,40,28,.25)' }} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold truncate" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? bn : en} · {settings.language === 'bn' ? 'নামাজ লক' : 'Prayer Lock'}</span>
                      <span className="block text-xs truncate" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'ওয়াক্তের পর লক শুরু' : 'Lock starts after waqt'}</span>
                    </span>
                    <span className="shrink-0 rounded-full px-3 py-1.5 text-sm font-bold" style={{ backgroundColor: 'var(--qg-gold-soft)', color: 'var(--qg-text)', border: '1px solid var(--qg-gold)' }}>{curLabel}</span>
                    <span className="shrink-0 font-bold" style={{ color: 'var(--qg-gold)' }}>{isOpen ? '▴' : '▾'}</span>
                  </button>
                  {isOpen && (
                    <div className="flex gap-1.5 flex-wrap px-3 pb-3 pt-1">
                      {Array.from(new Set([0,5,10,15,30,40,45,48,60,73,75,cur])).sort((a,b)=>a-b).map((o) => (
                        <button key={o} type="button" onClick={() => { const next = { ...effectiveLockOffsets(settings as any), [key]: o }; try{localStorage.setItem('qgLockDefaultsV45','1');}catch{} onUpdateSettings({ prayerLockOffsets: next } as any); (window as any).QirvoBridge?.setPrayerLock(!!(settings as any).prayerLockEnabled, 20, lockOffsetsCsv(settings as any, next, [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha]), ((settings as any).prayerLockApps || []).join(','), [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha].join(',')); setOpenOffset(null); }}
                          className="flex-1 min-w-[52px] py-2.5 rounded-xl border text-sm font-bold cursor-pointer" style={{ borderColor: cur === o ? 'var(--qg-gold)' : 'var(--qg-border)', color: 'var(--qg-text)', backgroundColor: cur === o ? 'var(--qg-gold-soft)' : 'transparent' }}>{settings.language === 'bn' ? (o===0 ? 'সাথে সাথে' : `${bnDigits(o)} মি.`) : (o===0 ? '0' : `+${o}`)}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <p className="text-xs" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'উদাহরণ আজ: আসর ওয়াক্ত ৩:৪০, জামাত ৪:০০ — লক শুরু ৩:৫৫ থেকে, জামাতের ৫ মিনিট আগে। ঋতু বদলালে অ্যাপ নিজে হিসাব বদলে নেবে। চাইলে নিজে বদলাতে পারবেন।' : 'Example today: Asr waqt 3:40, jamaat 4:00 — lock starts 3:55, 5 min before jamaat. The app recalculates as seasons change. You can override manually.'}</p>
          </div>
          <div>
            <p className="text-sm font-bold mb-2" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'অটো লক: প্রতিটা নামাজে ২০ মিনিট বন্ধ থাকবে (অটো সিলেক্ট করা, কিছু করতে হবে না)' : 'Auto lock: every prayer blocks for 20 minutes (auto-selected, nothing to do)'}</p>
            <p className="text-sm font-bold mb-2 mt-4" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'নিজে লক করুন — কতক্ষণ বন্ধ রাখবেন (manual, অটো থেকে আলাদা)' : 'Lock now yourself — duration (manual, separate from auto)'}</p>
            <div className="flex gap-2">
              {[10,20,30].map((m) => (
                <button key={m} type="button" onClick={() => { onUpdateSettings({ manualLockMinutes: m } as any); }}
                  className="flex-1 py-3 rounded-2xl border font-bold cursor-pointer" style={{ borderColor: ((settings as any).manualLockMinutes || 20) === m ? 'var(--qg-gold)' : 'var(--qg-border)', color: 'var(--qg-text)', backgroundColor: ((settings as any).manualLockMinutes || 20) === m ? 'var(--qg-gold-soft)' : 'transparent' }}>{settings.language === 'bn' ? `${bnDigits(m)} মিনিট` : `${m} min`}</button>
              ))}
            </div>
            <p className="text-xs mt-2" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'এই সময়টা শুধু নিজে 🔒 লক করুন চাপলে কাজ করবে। নামাজের অটো লক সবসময় ২০ মিনিট, এতে বদলাবে না।' : 'This only applies when you tap 🔒 Lock now yourself. The auto prayer lock is always 20 minutes and does not change with this.'}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-bold" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'নিজে লক করলে যে অ্যাপগুলো বন্ধ থাকবে (নামাজের অটো লকে সব সোশ্যাল মিডিয়া এমনিতেই বন্ধ)' : 'Apps for manual lock (auto prayer lock blocks ALL social media anyway)'}</p>
            {renderInstantLock()}
            {(() => { const sel: string[] = (settings as any).prayerLockApps || []; const selApps = LIMIT_APPS.filter(([pkg]) => sel.includes(pkg)); return (
              <button type="button" onClick={() => setAppsOpen(!appsOpen)} className="qg-app-selector qg-chooseapps-btn w-full flex items-center gap-3 cursor-pointer text-left">
                <span className="qg-chooseapps-disc" aria-hidden="true"><img decoding="async" src="/icons/lock.png" alt="" className="qg-chooseapps-icon" /></span>
                <span className="flex-1 min-w-0">
                  <span className="qg-chooseapps-title block truncate">QirvoGlow · {bn ? 'অ্যাপ বেছে নিন' : 'Choose apps'}</span>
                  <span className="qg-chooseapps-sub block truncate">{selApps.length ? selApps.map(([, l]) => l).join(', ') : (bn ? 'কোনো অ্যাপ বেছে নেওয়া হয়নি' : 'No app selected')}</span>
                </span>
                <span className="flex shrink-0">
                  {selApps.slice(0, 4).map(([pkg], i) => (<span key={pkg} style={{ marginLeft: i ? -10 : 0, border: '2px solid rgba(255,255,255,.85)', borderRadius: 999 }}><AppLogo pkg={pkg} size={30} /></span>))}
                </span>
                <span className={`qg-chooseapps-arrow${appsOpen ? ' qg-open' : ''}`} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 9l7 7 7-7" stroke="#5c430c" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
              </button> ); })()}
            {appsOpen && (<>
            {LIMIT_APPS.map(([pkg,label]) => {
              const apps: string[] = (settings as any).prayerLockApps || [];
              const on = apps.includes(pkg);
              return (
                <label key={pkg} className="flex items-center justify-between rounded-2xl border px-4 py-3 cursor-pointer" style={{ borderColor: on ? 'var(--qg-gold)' : 'var(--qg-border)' }}>
                  <span className="flex items-center gap-3"><AppLogo pkg={pkg} size={34} /><span className="font-bold" style={{ color: 'var(--qg-text)' }}>{label}</span></span>
                  <input type="checkbox" className="w-5 h-5 accent-emerald-500" checked={on} onChange={(e) => {
                    const next = e.target.checked ? [...apps, pkg] : apps.filter((a) => a !== pkg);
                    onUpdateSettings({ prayerLockApps: next } as any);
                    (window as any).QirvoBridge?.setPrayerLock(!!(settings as any).prayerLockEnabled, 20, lockOffsetsCsv(settings as any, undefined, [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha]), next.join(','), [prayerTimes.fajr,prayerTimes.dhuhr,prayerTimes.asr,prayerTimes.maghrib,prayerTimes.isha].join(','));
                  }} />
                </label>
              );
            })}
            <button type="button" onClick={() => setAppsOpen(false)} className="w-full py-3 rounded-2xl font-bold cursor-pointer" style={{ backgroundColor: 'var(--qg-glow)', color: '#041410' }}>{bn ? '✓ সম্পন্ন' : '✓ Done'}</button>
            </>)}
          </div>
          <div className="qg-limit-glass space-y-3 rounded-3xl border p-4">
            <div className="flex items-center justify-between">
              <p className="font-bold" style={{ color: 'var(--qg-text)' }}>{bn ? '⏱️ দৈনিক অ্যাপ লিমিট' : '⏱️ Usage limits'}</p>
              <button type="button" onClick={() => { const first = LIMIT_APPS.find(([pkg]) => !(((settings as any).dailyAppLimits || {})[pkg] > 0)) || LIMIT_APPS[0]; openLimitPicker(first[0], first[1]); setShowAddLimit(true); }} className="text-sm font-bold cursor-pointer" style={{ color: '#7c3aed' }}>+ {bn ? 'লিমিট যোগ করুন' : 'ADD USAGE LIMIT'}</button>
            </div>
            <div className="rounded-2xl px-3.5 py-3" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.14), rgba(245,197,66,0.14))', border: '1px solid rgba(245,197,66,0.45)' }}>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--qg-text)' }}>
                {bn
                  ? '📱 আজ Facebook, YouTube-এর মতো সোশ্যাল মিডিয়া অ্যাপ কতক্ষণ চালাতে চান? এখানে প্রতিটা অ্যাপের জন্য সময় সেট করে দিন। সময় শেষ হলেই অ্যাপ নিজে নিজে লক হয়ে যাবে — সারাদিন আর চলবে না। রাত ১২টায় নতুন দিন শুরু হলে আবার খুলবে, ইনশাআল্লাহ।'
                  : '📱 How long do you want to use social media apps like Facebook and YouTube today? Set a time for each app here. When the time ends, the app locks automatically — it will not open again for the rest of the day. It opens again at midnight when the new day begins, in shaa Allah.'}
              </p>
              {bn && (
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--qg-text-muted)' }}>
                  How long do you want to use social media apps like Facebook and YouTube today? Set a time for each app here — when it ends, the app locks for the rest of the day and opens again at midnight, in shaa Allah.
                </p>
              )}
            </div>
            {LIMIT_APPS.filter(([pkg]) => (((settings as any).dailyAppLimits || {})[pkg] || 0) > 0).length === 0 && (
              <p className="text-xs" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'এখনো কোনো লিমিট সেট করা হয়নি — উপরে “+ লিমিট যোগ করুন” চাপুন।' : 'No limit set yet — tap “+ ADD USAGE LIMIT” above.'}</p>
            )}
            <div className="space-y-2">
              {LIMIT_APPS.filter(([pkg]) => (((settings as any).dailyAppLimits || {})[pkg] || 0) > 0).map(([pkg, label]) => {
                const cur = ((settings as any).dailyAppLimits || {})[pkg];
                return (
                  <div key={pkg} className="flex items-center gap-3 rounded-2xl border px-3 py-2.5" style={{ borderColor: 'var(--qg-border)' }}>
                    <AppLogo pkg={pkg} size={36} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold" style={{ color: 'var(--qg-text)' }}>{label}</span>
                      <span className="block text-xs" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'আজ ব্যবহার' : "Today's usage"}: {fmtUsage(todayUsage[pkg])} · {bn ? 'লিমিট' : 'Limit'} {fmtDur(cur)}</span>
                    </span>
                    <button type="button" onClick={() => { openLimitPicker(pkg, label); setShowAddLimit(true); }} className="px-2 py-1 text-sm font-bold cursor-pointer" style={{ color: '#7c3aed' }}>{bn ? 'বদলান' : 'Edit'}</button>
                    <button type="button" onClick={() => deleteLimit(pkg)} className="px-2 py-1 text-sm font-bold cursor-pointer" style={{ color: '#dc2626' }}>{bn ? 'মুছুন' : 'Delete'}</button>
                  </div>
                );
              })}
            </div>
            {showAddLimit && limitPicker && createPortal(
              <div className="fixed inset-0 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 9999 }} onClick={() => { setShowAddLimit(false); setLimitPicker(null); setAppMenuOpen(false); }}>
                <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                  <p className="text-lg font-bold text-gray-900">{bn ? 'ব্যবহারের লিমিট যোগ করুন' : 'Add a usage limit'}</p>
                  <div className="relative rounded-lg border border-gray-400 px-3 pb-2 pt-3">
                    <span className="absolute -top-2 left-2 bg-white px-1 text-xs text-gray-500">{bn ? 'অ্যাপ্লিকেশন' : 'Application'}</span>
                    <button type="button" onClick={() => setAppMenuOpen(!appMenuOpen)} className="flex w-full items-center gap-2.5 cursor-pointer">
                      <AppLogo pkg={limitPicker.pkg} size={32} />
                      <span className="flex-1 text-left text-base font-medium text-gray-900">{limitPicker.label}</span>
                      <span className="text-gray-500">{appMenuOpen ? '▴' : '▾'}</span>
                    </button>
                    {appMenuOpen && (
                      <div className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                        {LIMIT_APPS.map(([pkg, label]) => (
                          <button key={pkg} type="button" onClick={() => { openLimitPicker(pkg, label); setAppMenuOpen(false); }} className="flex w-full items-center gap-3 px-3 py-2.5 cursor-pointer" style={{ backgroundColor: pkg === limitPicker.pkg ? '#f3e8ff' : '#fff' }}>
                            <AppLogo pkg={pkg} size={30} />
                            <span className="flex-1 text-left font-medium text-gray-900">{label}</span>
                            {pkg === limitPicker.pkg && <span style={{ color: '#7c3aed' }}>✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{bn ? 'আজ ব্যবহার' : "Today's usage"}: {fmtUsage(todayUsage[limitPicker.pkg])}</p>
                  <p className="text-sm font-medium text-gray-800">{bn ? 'লিমিট সময়' : 'Limit Time'}</p>
                  <div className="relative flex justify-center gap-10 py-1">
                    <div className="pointer-events-none absolute left-1/2 top-1/2 h-11 w-56 -translate-x-1/2 -translate-y-1/2 border-y-2 border-gray-300" />
                    {([['h', pickH, setPickH, 10, bn ? 'ঘণ্টা' : 'hrs'], ['m', pickM, setPickM, 59, bn ? 'মিনিট' : 'mins']] as const).map(([kind, val, setter, max, unit]) => (
                      <div key={kind} className="h-36 w-24 overflow-y-auto text-center" style={{ scrollSnapType: 'y mandatory', scrollbarWidth: 'none' }}>
                        <div className="h-12" />
                        {Array.from({ length: max + 1 }, (_, n) => (
                          <button key={n} type="button" onClick={() => (setter as any)(n)} className="block h-11 w-full cursor-pointer text-lg" style={{ scrollSnapAlign: 'center', fontWeight: val === n ? 800 : 400, color: val === n ? '#111827' : '#9ca3af' }}>
                            {bn ? bnDigits(n) : n} {unit}
                          </button>
                        ))}
                        <div className="h-12" />
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setAdvOpen(!advOpen)} className="text-sm font-medium cursor-pointer" style={{ color: '#7c3aed' }}>{bn ? 'অতিরিক্ত অপশন' : 'Advanced Options'} {advOpen ? '▴' : '▾'}</button>
                  {advOpen && (
                    <div className="space-y-2 rounded-lg bg-gray-50 p-3">
                      <p className="text-xs text-gray-600">{bn ? 'সময় শেষ হলে আজ আর অ্যাপ চলবে না। রাত ১২টায় আবার নতুন দিন শুরু হবে।' : 'When the limit finishes, the app stays locked for the rest of today and resets at midnight.'}</p>
                      <button type="button" onClick={() => { saveLimit(0); setShowAddLimit(false); }} className="text-sm font-bold cursor-pointer text-red-600">{bn ? 'এই অ্যাপের লিমিট বন্ধ করুন' : 'Turn off limit for this app'}</button>
                    </div>
                  )}
                  <div className="flex gap-3 pt-1">
                    <button type="button" onClick={() => { setShowAddLimit(false); setLimitPicker(null); }} className="flex-1 rounded-lg border-2 py-3 font-bold tracking-wide cursor-pointer" style={{ borderColor: '#7c3aed', color: '#7c3aed' }}>{bn ? 'বাতিল' : 'CANCEL'}</button>
                    <button type="button" onClick={() => { saveLimit(pickH * 60 + pickM); setShowAddLimit(false); }} className="flex-[1.4] rounded-lg py-3 font-bold tracking-wide text-white cursor-pointer" style={{ backgroundColor: '#7c3aed' }}>{bn ? 'সেভ করুন' : 'SAVE'}</button>
                  </div>
                </div>
              </div>, document.body)}
            <p className="text-[11px] opacity-75" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'কাজ করতে Usage Access + Overlay অনুমতি দুটোই লাগবে (নিচের বাটন)।' : 'Needs both Usage Access + Overlay permission (buttons below).'}</p>
          </div>
          {(() => { const badge = (ok?: boolean) => ok === undefined ? '' : ok ? (bn ? ' · চালু' : ' · ON') : (bn ? ' · বন্ধ' : ' · OFF'); const missing = lockPerms.usage === false || lockPerms.overlay === false; return (<>
          {missing && <div className="rounded-2xl border px-4 py-3 font-bold" style={{ borderColor: '#ef4444', color: '#ef4444' }}>{bn ? '⚠️ অনুমতি বন্ধ থাকলে লক কাজ করবে না! নিচের দুটো বাটনে গিয়ে দুটোই চালু করুন।' : '⚠️ Lock will not work while a permission is OFF! Turn both on below.'}</div>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => (window as any).QirvoBridge?.openUsageAccess()} className="qg-perm-btn qg-perm-gold cursor-pointer">{settings.language === 'bn' ? '১. Usage Access দিন' : '1. Usage Access'}{badge(lockPerms.usage)}</button>
            <button type="button" onClick={() => (window as any).QirvoBridge?.openOverlay()} className="qg-perm-btn qg-perm-green cursor-pointer">{settings.language === 'bn' ? '২. Overlay অনুমতি' : '2. Overlay Permission'}{badge(lockPerms.overlay)}</button>
          </div>
          <button type="button" onClick={() => (window as any).QirvoBridge?.openBatterySettings?.()} className="qg-perm-btn qg-perm-battery w-full cursor-pointer">{bn ? '৩. ব্যাটারি সাশ্রয় থেকে ছাড় দিন (Oppo-তে জরুরি)' : '3. Allow background running (battery exemption)'}{badge(lockPerms.battery)}</button>
          <button type="button" onClick={() => (window as any).QirvoBridge?.openAccessibilitySettings?.()} className="qg-perm-btn qg-perm-green w-full cursor-pointer">{bn ? '৪. সাথে সাথে লক চালু করুন (Accessibility)' : '4. Instant lock (Accessibility)'}{badge(lockPerms.access)}</button>
          {lockPerms.access === false && <div className="rounded-2xl border px-4 py-3 font-bold" style={{ borderColor: '#ef4444', color: '#ef4444' }}>{bn ? '⚠️ ৪ নম্বর (Instant Lock) বন্ধ আছে — এটা বন্ধ থাকলে Facebook-এ ক্লিক দিলে লক আসার আগে Facebook এক মুহূর্ত দেখা যাবেই। সাথে সাথে লকের জন্য ৪ নম্বরটা চালু করুন।' : '⚠️ #4 Instant Lock is OFF — while it is off, Facebook will show for a moment before the lock covers it. Turn #4 on for instant lock.'}</div>}
          <p className="text-[11px] opacity-75" style={{ color: 'var(--qg-text-muted)' }}>{bn ? '৪ নম্বরটা চালু থাকলে Facebook-এ ক্লিক দেওয়ার সাথে সাথেই লক স্ক্রিন আসবে, Facebook এক সেকেন্ডও দেখা যাবে না। সেটিংসে গিয়ে QirvoGlow Instant Lock খুঁজে চালু করুন।' : 'With #4 ON, the lock screen covers Facebook the moment you tap it — no 1-2 second glimpse. In Settings, find QirvoGlow Instant Lock and turn it on.'}</p>
          <button type="button" onClick={() => (window as any).QirvoBridge?.setDeviceAdmin?.(!lockPerms.admin)} className="qg-perm-btn qg-perm-gold w-full cursor-pointer">{lockPerms.admin ? (bn ? '🛡️ ডিলিট সুরক্ষা চালু আছে — বন্ধ করতে টিপ দিন' : '🛡️ Uninstall protection ON — tap to turn off') : (bn ? '🛡️ ডিলিট সুরক্ষা চালু করুন (Device Admin)' : '🛡️ Uninstall protection (Device Admin)')}{badge(lockPerms.admin)}</button>
          <p className="text-[11px] opacity-75" style={{ color: 'var(--qg-text-muted)' }}>{bn ? 'ডিলিট সুরক্ষা চালু থাকলে QirvoGlow অ্যাপটা ডিলিট/uninstall করা যাবে না। কখনো ডিলিট করতে চাইলে আগে এখান থেকে সুরক্ষা বন্ধ করুন, তারপর ডিলিট করুন।' : 'While uninstall protection is ON, QirvoGlow cannot be deleted/uninstalled. To delete it one day, turn this OFF here first, then uninstall.'}</p>
          </>); })()}
          <label className={`qg-enable-lock-row qg-premium-toggle-row qg-silence-row ${!!(settings as any).prayerDnd ? 'is-on' : 'is-off'} flex items-center gap-3.5 rounded-[26px] border p-4 cursor-pointer`}>
            <span className="qg-enable-lock-icon qg-silence-icon shrink-0"><BellOff size={27} strokeWidth={2.4} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[17px] font-extrabold leading-snug" style={{ color: 'var(--qg-text)' }}>{lui.silence.replace(/^🔕\s*/, '')}</span>
              <span className="block text-xs mt-0.5 leading-snug" style={{ color: 'var(--qg-text-muted)' }}>{lui.silenceSub}</span>
            </span>
            <span className="qg-toggle-controls shrink-0">
              <span className="qg-enable-lock-state">{!!(settings as any).prayerDnd ? lui.on : lui.off}</span>
              <input type="checkbox" className="qg-premium-switch" checked={!!(settings as any).prayerDnd}
              onChange={(e) => { const on = e.target.checked; onUpdateSettings({ prayerDnd: on } as any); const bridge = (window as any).QirvoBridge; bridge?.setPrayerDnd(on); if (on) { let granted = lockPerms.dnd === true; try { granted = String(bridge?.getLockPermissions?.() || '').includes('dnd=1'); } catch {} if (!granted) bridge?.openDndAccess(); } setTimeout(refreshPerms, 600); }} />
            </span>
          </label>
          {!!(settings as any).prayerDnd && lockPerms.dnd === false && (
            <button type="button" onClick={() => (window as any).QirvoBridge?.openDndAccess()} className="w-full rounded-2xl border px-4 py-3 font-bold text-left cursor-pointer" style={{ borderColor: '#ef4444', color: '#ef4444' }}>{lui.dndNeed}</button>
          )}
          {!!(settings as any).prayerDnd && lockPerms.dnd === true && (
            <p className="text-xs font-bold text-center" style={{ color: 'var(--qg-glow)' }}>{lui.dndOk}</p>
          )}
          <label className={`qg-enable-lock-row qg-premium-toggle-row qg-summary-row ${!!(settings as any).prayerSummary ? 'is-on' : 'is-off'} flex items-center gap-3.5 rounded-[26px] border p-4 cursor-pointer`}>
            <span className="qg-enable-lock-icon qg-summary-toggle-icon shrink-0"><ListChecks size={28} strokeWidth={2.4} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[17px] font-extrabold leading-snug" style={{ color: 'var(--qg-text)' }}>{sui.title}</span>
              <span className="block text-xs mt-0.5 leading-snug" style={{ color: 'var(--qg-text-muted)' }}>{sui.sub}</span>
            </span>
            <span className="qg-toggle-controls shrink-0">
              <span className="qg-enable-lock-state">{!!(settings as any).prayerSummary ? lui.on : lui.off}</span>
              <input type="checkbox" className="qg-premium-switch" checked={!!(settings as any).prayerSummary}
                onChange={(e) => { const on = e.target.checked; onUpdateSettings({ prayerSummary: on } as any); (window as any).QirvoBridge?.setSummaryEnabled?.(on); setTimeout(() => { refreshPerms(); refreshSummary(); }, 600); }} />
            </span>
          </label>
          {!!(settings as any).prayerSummary && (
            <PrayerSummaryCard language={settings.language} enabled />
          )}
          <button type="button" onClick={() => (window as any).QirvoBridge?.testLock()} className="qg-3d-btn qg-3d-gold w-full py-3.5 font-bold cursor-pointer">{settings.language === 'bn' ? '👁️ প্রিভিউ দেখুন' : '👁️ Preview Lock Screen'}</button>
          <p className="text-xs text-center" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'নামাজের লক ওয়াক্তের পর বেছে নেওয়া সময় থেকে কাজ করবে। এখনই লক করতে সময় বেছে 🔒 লক করুন বাটনে ট্যাপ দিন — প্রিভিউ বাটনে লকের পর্দা দেখে নিন।' : 'Prayer lock runs from the chosen time after waqt. To lock right now, choose a duration and tap 🔒 Lock now. Use Preview to see the lock screen.'}</p>
        </div>
      )}

      {/* ================= FAJR ALARM WITH WAKE CHALLENGE ================= */}
      {subView === 'fajr' && (
        <div className="qg-enter qg-fajr max-w-2xl mx-auto space-y-5">
          <div
            className="rounded-3xl p-6 sm:p-8 border space-y-6 qg-mushaf-surface qg-premium-card"
            style={{ borderColor: 'var(--qg-border-strong)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-semibold" style={{ color: 'var(--qg-text)' }}>
                  {strings.fajrAlarm}
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--qg-text-muted)' }}>
                  {settings.language === 'bn' ? 'ছোট্ট একটি চ্যালেঞ্জ শেষ না করা পর্যন্ত বাজতেই থাকবে।' : 'Keeps ringing gently until you complete a short wake-up challenge.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.fajrAlarmEnabled}
                onClick={() => onUpdateSettings({ fajrAlarmEnabled: !settings.fajrAlarmEnabled })}
                className="qg-fajr-active min-h-[40px] px-4 rounded-xl text-xs font-semibold border cursor-pointer shrink-0"
                style={{
                  backgroundColor: settings.fajrAlarmEnabled ? 'var(--qg-glow-soft)' : 'transparent',
                  borderColor: settings.fajrAlarmEnabled ? 'var(--qg-glow)' : 'var(--qg-border)',
                  color: settings.fajrAlarmEnabled ? 'var(--qg-glow)' : 'var(--qg-text-muted)',
                }}
              >
                {settings.fajrAlarmEnabled ? (settings.language === 'bn' ? 'চালু' : 'Active') : (settings.language === 'bn' ? 'বন্ধ' : 'Off')}
              </button>
            </div>

            {/* Streak & Gems Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="qg-fajr-stat rounded-2xl p-4 border">
                <span className="text-xs block" style={{ color: 'var(--qg-text-muted)' }}>{strings.fajrStreak}</span>
                <div className="mt-1 font-mono-num text-2xl font-semibold" style={{ color: 'var(--qg-glow)' }}>
                  {progress.fajrStreak} {strings.days}
                </div>
              </div>
              <div className="qg-fajr-stat rounded-2xl p-4 border">
                <span className="text-xs block" style={{ color: 'var(--qg-text-muted)' }}>{strings.gems}</span>
                <div className="mt-1 font-mono-num text-2xl font-semibold flex items-center gap-2" style={{ color: 'var(--qg-gold)' }}>
                  <Gem className="w-5 h-5" />
                  {progress.gems}
                </div>
              </div>
            </div>

            {/* Time & Challenge Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs" style={{ color: 'var(--qg-text-muted)' }}>
                  {settings.language === 'bn' ? 'অ্যালার্মের সময় (আজ ফজর: ' : 'Alarm Time (Fajr today: '}{formatPrayerHour(prayerTimes.fajr, settings.use24Hour, settings.language)})
                </span>
                <QgTimePicker value={settings.fajrAlarmTime} onChange={(v) => onUpdateSettings({ fajrAlarmTime: v })} bn={settings.language === 'bn'} label={settings.language === 'bn' ? 'অ্যালার্মের সময়' : 'Alarm Time'} />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs block" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'বন্ধ করার চ্যালেঞ্জ' : 'Dismiss Challenge'}</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['math', 'phrase', 'shake'] as FajrChallengeType[]).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => onUpdateSettings({ fajrChallenge: ch })}
                      className={`qg-fajr-challenge ${settings.fajrChallenge === ch ? 'qg-chip-active' : ''}`}
                      style={{
                        borderColor: settings.fajrChallenge === ch ? 'var(--qg-gold)' : 'var(--qg-border)',
                        backgroundColor: settings.fajrChallenge === ch ? 'var(--qg-gold-soft)' : 'transparent',
                        color: settings.fajrChallenge === ch ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                      }}
                    >
                      {settings.language === 'bn' ? ({ math: 'গণিত', phrase: 'বাক্য', shake: 'ঝাঁকাও' } as any)[ch] : ch}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startWakeChallenge}
              className="qg-fajr-test w-full min-h-[48px] rounded-2xl text-sm font-semibold transition-transform active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: 'var(--qg-gold)', color: '#041410' }}
            >
              {strings.testAlarm}
            </button>
          </div>
        </div>
      )}

      {/* ================= QIBLA COMPASS + WORLD GEODESIC MAP ================= */}
      {subView === 'qibla' && (
        <div className="qg-enter qg-qibla max-w-3xl mx-auto space-y-5">
          <div className="qg-qibla-head flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl font-semibold" style={{ color: 'var(--qg-text)' }}>
                {settings.language === 'bn' ? 'কিবলার দিক' : 'Qibla Direction'}
              </h2>
              <p className="text-xs mt-1 font-mono-num" style={{ color: 'var(--qg-text-muted)' }}>
                {settings.language === 'bn' ? `${bnDigits(qiblaBearing.toFixed(1))}° · ${bnDigits(kaabaKm.toLocaleString())} কিমি মক্কা পর্যন্ত` : `${qiblaBearing.toFixed(1)}° ${getCompassDirection(qiblaBearing)} · ${kaabaKm.toLocaleString()} km to Makkah`} · {locationLabel}
              </p>
            </div>
            <div className="qg-qibla-toggle flex items-center gap-1 p-1 rounded-xl border">
              <button
                type="button"
                onClick={() => setQiblaMode('compass')}
                className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: qiblaMode === 'compass' ? 'var(--qg-gold-soft)' : 'transparent',
                  color: qiblaMode === 'compass' ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                }}
              >
                <Compass className="w-3.5 h-3.5" />
                {settings.language === 'bn' ? 'কম্পাস' : 'Compass'}
              </button>
              <button
                type="button"
                onClick={() => setQiblaMode('map')}
                className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: qiblaMode === 'map' ? 'var(--qg-gold-soft)' : 'transparent',
                  color: qiblaMode === 'map' ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                }}
              >
                <MapIcon className="w-3.5 h-3.5" />
                {settings.language === 'bn' ? 'মানচিত্র' : 'Map'}
              </button>
            </div>
          </div>

          {qiblaMode === 'compass' ? (
            <div
              className="rounded-3xl p-8 border flex flex-col items-center gap-6 qg-mushaf-surface qg-premium-card qg-qibla-card"
              style={{ borderColor: 'var(--qg-border-strong)' }}
            >
              <div className="qg-compass relative w-64 h-64 sm:w-72 sm:h-72">
                <svg viewBox="0 0 280 280" className="w-full h-full">
                  <circle cx="140" cy="140" r="126" stroke="var(--qg-border-strong)" strokeWidth="1.5" fill="none" />
                  <circle cx="140" cy="140" r="106" stroke="var(--qg-border)" strokeDasharray="3 5" fill="none" />
                  {/* Rotating Compass Dial */}
                  <g transform={`rotate(${-deviceHeading} 140 140)`} style={{ transition: 'transform 220ms ease-out' }}>
                    {(settings.language === 'bn' ? ['উ', 'পূ', 'দ', 'প'] : ['N', 'E', 'S', 'W']).map((d, i) => (
                      <text
                        key={d}
                        x="140"
                        y="32"
                        textAnchor="middle"
                        fill={i === 0 ? 'var(--qg-gold)' : 'var(--qg-text-muted)'}
                        fontSize="14"
                        fontWeight="600"
                        transform={`rotate(${i * 90} 140 140)`}
                      >
                        {d}
                      </text>
                    ))}
                    {/* Qibla Glowing Pointer */}
                    <g transform={`rotate(${qiblaBearing} 140 140)`}>
                      <line x1="140" y1="140" x2="140" y2="48" stroke="#5ef2a5" strokeWidth="3" strokeLinecap="round" />
                      <polygon points="140,34 131,54 149,54" fill="#5ef2a5" />
                      {/* Stylized Kaaba mark */}
                      <rect x="132" y="14" width="16" height="14" rx="2" fill="#0b261d" stroke="#d8b268" strokeWidth="1.8" />
                      <line x1="132" y1="19" x2="148" y2="19" stroke="#d8b268" strokeWidth="1.5" />
                    </g>
                  </g>
                  <circle cx="140" cy="140" r="7" fill="var(--qg-gold)" />
                </svg>
              </div>
              <div className="w-full max-w-xs space-y-1.5 text-center">
                <label className="text-xs block" style={{ color: 'var(--qg-text-muted)' }}>
                  {Math.abs(((deviceHeading - qiblaBearing + 540) % 360) - 180) < 5 ? (settings.language === 'bn' ? '✅ এখন কিবলার দিকে আছেন' : '✅ Facing the Qibla') : (settings.language === 'bn' ? 'ফোন সমতল ধরে ধীরে ঘোরান — সবুজ কাঁটা উপরে এলে কিবলা' : 'Hold flat and turn — Qibla when the green needle points up')}
                </label>
                <p className="text-[11px]" style={{ color: 'var(--qg-text-subtle)' }}>
                  {settings.language === 'bn' ? 'ঢাকা থেকে কিবলা পশ্চিমের একটু উত্তরে (২৭৭°)। ফোন সমতল ধরে ধীরে ঘোরান — সবুজ কাঁটা যেদিকে, সেদিকেই কিবলা।' : 'Hold the phone flat and turn slowly — the green needle points to the Qibla.'}
                </p>
              </div>
            </div>
          ) : (
            <div
              className="rounded-3xl p-4 sm:p-6 border overflow-hidden qg-mushaf-surface qg-premium-card qg-qibla-card"
              style={{ borderColor: 'var(--qg-border-strong)' }}
            >
              <div>
              <svg viewBox={`${mapX} ${mapY} ${mapW} ${mapH}`} className="w-full h-auto rounded-2xl qg-qibla-realmap" role="img" aria-label={settings.language === 'bn' ? 'স্যাটেলাইট মানচিত্রে মক্কার দিক' : 'Satellite map showing the direction to Makkah'} style={{ background: '#062a44', boxShadow: '0 14px 30px rgba(3,40,30,.30)' }}>
                <defs>
                  <radialGradient id="kaabaGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#5ef2a5" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#5ef2a5" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="land3d" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3fae6a" /><stop offset="55%" stopColor="#1e7a4c" /><stop offset="100%" stopColor="#0d4d30" />
                  </linearGradient>
                  <linearGradient id="oceanShine" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity=".22" /><stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Real satellite earth image (NASA Blue Marble, bundled offline) */}
                <image href="/qibla-earth.jpg" x="0" y="0" width="600" height="300" preserveAspectRatio="none" />
                {/* Region labels, Google-Maps style with dark halo for clarity */}
                {([
                  ['Saudi Arabia', 'সৌদি আরব', 46, 25.5], ['India', 'ভারত', 78.5, 21.5],
                  ['Pakistan', 'পাকিস্তান', 69.5, 29.5], ['Iran', 'ইরান', 53.5, 32],
                  ['Egypt', 'মিসর', 30.5, 26.5], ['Arabian Sea', 'আরব সাগর', 64, 13.5],
                  ['Bay of Bengal', 'বঙ্গোপসাগর', 89, 14], ['Bangladesh', 'বাংলাদেশ', 90.4, 26.8],
                ] as const).map(([en, bn, lo, la]) => (
                  <text key={en} x={projX(lo)} y={projY(la)} textAnchor="middle" fill="#ffffff" fontSize={mapFs * 0.82} fontWeight="700"
                    style={{ paintOrder: 'stroke', stroke: 'rgba(0,20,35,.75)', strokeWidth: mapFs * 0.22, strokeLinejoin: 'round' }}>
                    {settings.language === 'bn' ? bn : en}
                  </text>
                ))}
                {/* Great Circle Geodesic Path */}
                <path d={arcPath} fill="none" stroke="#02120c" strokeOpacity=".45" strokeWidth={mapW * 0.011} strokeLinecap="round" transform={`translate(0 ${mapW * 0.008})`} />
                <path d={arcPath} fill="none" stroke="#5ef2a5" strokeWidth={mapW * 0.006} strokeDasharray={`${mapW * 0.014} ${mapW * 0.009}`} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 5px rgba(94,242,165,.9))' }} />
                {/* Origin City Marker */}
                <circle cx={projX(lng)} cy={projY(lat)} r={mapW * 0.026} fill="#ffffff" fillOpacity="0.25" />
                <circle cx={projX(lng)} cy={projY(lat)} r={mapW * 0.011} fill="#ffcf4d" stroke="#ffffff" strokeWidth={mapW * 0.0035} />
                <text x={projX(lng)} y={projY(lat) - mapFs * 1.15} textAnchor="middle" fill="#ffffff" fontSize={mapFs} fontWeight="800" style={{ paintOrder: 'stroke', stroke: 'rgba(0,20,35,.8)', strokeWidth: mapFs * 0.24, strokeLinejoin: 'round' }}>
                  {settings.language === 'bn' ? (activeCity.bnLabel || activeCity.name).split(',')[0] : activeCity.name}
                </text>
                {/* Kaaba Radiant Marker */}
                <circle cx={projX(KAABA_LNG)} cy={projY(KAABA_LAT)} r={mapW * 0.055} fill="url(#kaabaGlow)" />
                <g transform={`translate(${projX(KAABA_LNG)} ${projY(KAABA_LAT)}) scale(${Math.max(0.42, mapUnit * 1.15)}) translate(${-projX(KAABA_LNG)} ${-projY(KAABA_LAT)})`} style={{ filter: 'drop-shadow(0 5px 5px rgba(0,0,0,.55))' }}>
                  <polygon points={`${projX(KAABA_LNG)-8},${projY(KAABA_LAT)-8} ${projX(KAABA_LNG)-3},${projY(KAABA_LAT)-14} ${projX(KAABA_LNG)+11},${projY(KAABA_LAT)-14} ${projX(KAABA_LNG)+6},${projY(KAABA_LAT)-8}`} fill="#2b2b2b" stroke="#d8b268" strokeWidth="1.2" />
                  <rect x={projX(KAABA_LNG) - 8} y={projY(KAABA_LAT) - 8} width="14" height="13" rx="1.5" fill="#0a0a0a" stroke="#d8b268" strokeWidth="1.6" />
                  <polygon points={`${projX(KAABA_LNG)+6},${projY(KAABA_LAT)-8} ${projX(KAABA_LNG)+11},${projY(KAABA_LAT)-14} ${projX(KAABA_LNG)+11},${projY(KAABA_LAT)-1} ${projX(KAABA_LNG)+6},${projY(KAABA_LAT)+5}`} fill="#1c1c1c" stroke="#d8b268" strokeWidth="1.2" />
                  <line x1={projX(KAABA_LNG) - 8} y1={projY(KAABA_LAT) - 3.5} x2={projX(KAABA_LNG) + 6} y2={projY(KAABA_LAT) - 3.5} stroke="#e8c877" strokeWidth="2.4" />
                </g>
                <text x={projX(KAABA_LNG)} y={projY(KAABA_LAT) - mapFs * 1.5} textAnchor="middle" fill="#7dffb8" fontSize={mapFs} fontWeight="800" style={{ paintOrder: 'stroke', stroke: 'rgba(0,20,35,.85)', strokeWidth: mapFs * 0.24, strokeLinejoin: 'round' }}>
                  {settings.language === 'bn' ? 'মক্কা 🕋' : 'Makkah 🕋'}
                </text>
              </svg>
              </div>
              <p className="mt-3 text-center text-xs" style={{ color: 'var(--qg-text-muted)' }}>
                {settings.language === 'bn' ? `সবচেয়ে ছোট পথ (${bnDigits(kaabaKm.toLocaleString())} কিমি) · আসল স্যাটেলাইট ছবি (NASA Blue Marble) — অফলাইনেও চলে।` : `Great-circle shortest path (${kaabaKm.toLocaleString()} km) · Real satellite image (NASA Blue Marble), works offline.`}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ================= DHIKR BEAD-RING COUNTER ================= */}
      {subView === 'dhikr' && (
        <div className="qg-enter qg-dhikr max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          <div
            className="md:col-span-7 rounded-3xl p-6 sm:p-8 border flex flex-col items-center justify-center gap-6 qg-mushaf-surface qg-premium-card"
            style={{ borderColor: 'var(--qg-border-strong)' }}
          >
            {/* Preset Selector */}
            <div className="flex flex-wrap justify-center gap-1.5">
              {DHIKR_PRESETS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPresetIdx(i);
                    setDhikrCount(0);
                  }}
                  className={`qg-dhikr-chip ${presetIdx === i ? 'qg-chip-active' : ''}`}
                  style={{
                    borderColor: presetIdx === i ? 'var(--qg-gold)' : 'var(--qg-border)',
                    backgroundColor: presetIdx === i ? 'var(--qg-gold-soft)' : 'transparent',
                    color: presetIdx === i ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
                  }}
                >
                  {settings.language === 'bn' ? p.labelBn : p.label}
                </button>
              ))}
            </div>

            <button type="button" aria-label={dhikrVoice ? 'Voice on' : 'Voice off'} onClick={() => { const v = !dhikrVoice; setDhikrVoice(v); try { localStorage.setItem('qg-dhikr-voice', v ? '1' : '0'); } catch {} try { (window as any).QirvoBridge?.setDhikrVoice?.(v); } catch {} }} className="qg-voice-toggle">
              <span className="qg-voice-disc">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5H4z" fill="currentColor"/><path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>{!dhikrVoice && <path d="M3.5 3.5l17 17" stroke="#e5484d" strokeWidth="2.4" strokeLinecap="round"/>}</svg>
              </span>
              <span>{settings.language === 'bn' ? (dhikrVoice ? 'ভয়েস চালু' : 'ভয়েস বন্ধ') : (dhikrVoice ? 'Voice On' : 'Voice Off')}</span>
            </button>
            <div className="text-[11px] text-center -mt-3" style={{ color: 'var(--qg-text-muted)' }}>
              {settings.language === 'bn' ? 'একটা শেষ হলেই পরেরটা নিজে নিজে আসবে · দরূদ ১০০ বার' : 'Finishing one moves to the next automatically · Durood ×100'}
            </div>

            {/* Interactive Bead-Ring Button */}
            <button
              type="button"
              onClick={handleDhikrTap}
              aria-label={settings.language === 'bn' ? `${currentPreset.labelBn} গুনুন, এখন ${bnDigits(dhikrCount)} / ${bnDigits(effectiveTarget)}` : `Count ${currentPreset.label}, currently ${dhikrCount} of ${effectiveTarget}`}
              className={`qg-dhikr-ring qg-dhikr-ring-${currentPreset.id} relative w-72 h-72 max-w-[86vw] aspect-square rounded-full flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2`}
              style={{
                transform: beadRipple ? 'scale(1.025)' : 'scale(1)',
              }}
            >
              {/* twinkling nur stars inside the orb */}
              <span className="qg-dhikr-stars" aria-hidden="true">
                {[[18, 24], [78, 16], [88, 44], [70, 82], [30, 86], [12, 58], [52, 10], [92, 70]].map(([x, y], i) => (
                  <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.45}s` }} />
                ))}
              </span>
              {/* slow-rotating golden ornament ring */}
              <svg viewBox="0 0 260 260" className="qg-dhikr-ornament absolute inset-0 w-full h-full" aria-hidden="true">
                <circle cx="130" cy="130" r="124" fill="none" stroke="rgba(216,178,104,.55)" strokeWidth="1.6" strokeDasharray="2 7" strokeLinecap="round" />
                <circle cx="130" cy="130" r="118" fill="none" stroke="rgba(246,221,159,.35)" strokeWidth="1" />
              </svg>
              <svg viewBox="0 0 260 260" className="absolute inset-0 w-full h-full -rotate-90">
                <defs>
                  <linearGradient id="qgDhikrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f6dd9f" />
                    <stop offset="55%" stopColor="#5ef2a5" />
                    <stop offset="100%" stopColor="#1fd68a" />
                  </linearGradient>
                </defs>
                <circle cx="130" cy="130" r={ringRadius} stroke="rgba(246,221,159,.22)" strokeWidth="9" fill="none" />
                <circle
                  cx="130"
                  cy="130"
                  r={ringRadius}
                  stroke="url(#qgDhikrGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - progressRatio)}
                  style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(.2,.9,.3,1.2)', filter: 'drop-shadow(0 0 10px rgba(94,242,165,0.65))' }}
                />
                {/* 33 golden beads along ring; newest bead glows green */}
                {Array.from({ length: 33 }).map((_, idx) => {
                  const angle = (idx / 33) * Math.PI * 2;
                  const bx = 130 + Math.cos(angle) * 94;
                  const by = 130 + Math.sin(angle) * 94;
                  const lit = idx / 33 < progressRatio;
                  const newest = lit && (idx + 1) / 33 >= progressRatio;
                  return (
                    <circle
                      key={idx}
                      cx={bx}
                      cy={by}
                      r={newest ? 5 : lit ? 3.8 : 2.4}
                      fill={newest ? '#5ef2a5' : lit ? '#f0cf87' : 'rgba(246,221,159,.35)'}
                      style={lit ? { filter: `drop-shadow(0 0 ${newest ? 7 : 4}px ${newest ? 'rgba(94,242,165,.95)' : 'rgba(240,207,135,.8)'})`, transition: 'r 180ms ease-out' } : undefined}
                    />
                  );
                })}
              </svg>
              {/* tap bursts: expanding light ring + sparks flying up/out + rising +1 */}
              {dhikrBursts.map((burst) => (
                <span key={burst.id} className={`qg-dhikr-burst qg-dhikr-burst-${burst.presetId} ${burst.big ? 'qg-dhikr-burst-big' : ''}`} aria-hidden="true">
                  <i className="qg-dhikr-ripple" />
                  <i className="qg-dhikr-ripple qg-dhikr-ripple2" />
                  {Array.from({ length: burst.big ? 18 : 12 }).map((_, i) => (
                    <i
                      key={i}
                      className="qg-dhikr-spark"
                      style={{ '--a': `${(360 / (burst.big ? 18 : 12)) * i + (burst.id % 5) * 7}deg`, '--d': `${burst.big ? 118 : 92}px`, animationDelay: `${(i % 4) * 24}ms` } as React.CSSProperties}
                    />
                  ))}
                  <b className="qg-dhikr-plus">{burst.big ? '✓' : '+1'}</b>
                </span>
              ))}
              <div className="relative z-10 text-center px-8">
                <div key={presetIdx} className={`qg-dhikr-arabic font-quran-uthmani leading-snug ${currentPreset.id === 'durood' ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-4xl'}`}>
                  {currentPreset.arabic}
                </div>
                <div key={`${presetIdx}-${dhikrCount}`} className="qg-dhikr-count mt-1 font-mono-num text-6xl font-bold">
                  {settings.language === 'bn' ? bnDigits(dhikrCount) : dhikrCount}
                </div>
                <div className="qg-dhikr-sub text-xs font-mono-num mt-1">
                  / {settings.language === 'bn' ? bnDigits(effectiveTarget) : effectiveTarget} · {strings.tapToCount}
                </div>
              </div>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {[33, 34, 99, 100].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setDhikrTarget(t);
                    localStorage.setItem('qgDhikrTarget', String(t));
                    setCustomTargetInput(String(t));
                    setDhikrCount(0);
                  }}
                  className={`qg-dhikr-target ${dhikrTarget === t && !currentPreset.fixedTarget ? 'qg-chip-active' : ''}`}
                  style={{
                    borderColor: dhikrTarget === t ? 'var(--qg-glow)' : 'var(--qg-border)',
                    color: dhikrTarget === t ? 'var(--qg-glow)' : 'var(--qg-text-muted)',
                  }}
                >
                  {settings.language === 'bn' ? bnDigits(t) : t}
                </button>
              ))}
              <label className="qg-dhikr-custom-wrap">
                <span aria-hidden="true">✎</span>
                <span>{settings.language === 'bn' ? 'নিজের সংখ্যা' : 'Custom'}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={10000}
                  aria-label={settings.language === 'bn' ? 'নিজের সংখ্যা বসান, যেমন ৩৪' : 'Set your own dhikr count, for example 34'}
                  placeholder={settings.language === 'bn' ? '৩৪' : '34'}
                  value={customTargetInput}
                  onChange={(e) => {
                    setCustomTargetInput(e.target.value);
                    const num = Math.floor(Number(e.target.value));
                    if (num >= 1 && num <= 10000) {
                      setDhikrTarget(num);
                      localStorage.setItem('qgDhikrTarget', String(num));
                      if (dhikrCount >= num) setDhikrCount(0);
                    }
                  }}
                  onBlur={() => setCustomTargetInput(String(dhikrTarget))}
                  className="qg-dhikr-custom"
                  style={{ color: 'var(--qg-text)' }}
                />
              </label>
              <button
                type="button"
                aria-label={settings.language === 'bn' ? 'তাসবীহ রিসেট করুন' : 'Reset dhikr counter'}
                onClick={() => setDhikrCount(0)}
                className="qg-dhikr-reset"
                style={{ borderColor: 'var(--qg-border)', color: 'var(--qg-text-muted)' }}
              >
                <RotateCcw className="w-3 h-3" />
                {strings.reset}
              </button>
            </div>
          </div>

          {/* History Panel */}
          <div className="qg-dhikr-history md:col-span-5 rounded-3xl p-5 border space-y-3">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--qg-text)' }}>
              {settings.language === 'bn' ? 'সাম্প্রতিক সম্পন্ন' : 'Recent Completions'}
            </h3>
            {progress.dhikrHistory.length === 0 ? (
              <p className="text-xs leading-relaxed py-8 text-center" style={{ color: 'var(--qg-text-muted)' }}>
                {settings.language === 'bn' ? 'লক্ষ্য শেষ করলেই এখানে সংরক্ষিত হবে ও জেমস পাবেন।' : 'Complete a target cycle to save it here and earn Light Gems.'}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {progress.dhikrHistory.map((h) => {
                  const preset = DHIKR_PRESETS.find((d) => d.label === h.label);
                  const theme: Record<string, { c1: string; c2: string; icon: string }> = {
                    subhan: { c1: '#0a7a55', c2: '#043d2c', icon: '✦' },
                    alhamd: { c1: '#b8860b', c2: '#7a5205', icon: '❖' },
                    akbar: { c1: '#0e7490', c2: '#164e63', icon: '☾' },
                    astagh: { c1: '#7c3aed', c2: '#4c1d95', icon: '✿' },
                    tahlil: { c1: '#be185d', c2: '#831843', icon: '◆' },
                    durood: { c1: '#c2410c', c2: '#7c2d12', icon: '✧' },
                  };
                  const th = theme[preset?.id || 'subhan'];
                  return (
                    <div key={h.id} className="qg-dhikr-history-row" style={{ ['--dh-c1' as any]: th.c1, ['--dh-c2' as any]: th.c2 }}>
                      <span className="qg-dhikr-history-badge" aria-hidden="true">{th.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-[13px] font-extrabold" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? (preset?.labelBn || h.label) : h.label}</span>
                          {preset && <span className="font-quran-uthmani text-base leading-none" style={{ color: th.c1 }}>{preset.arabic}</span>}
                        </div>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--qg-text-subtle)' }}>
                          {new Date(h.completedAt).toLocaleTimeString(settings.language === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                          {' · '}{settings.language === 'bn' ? 'সম্পন্ন ✓' : 'Completed ✓'}
                        </div>
                      </div>
                      <span className="qg-dhikr-history-count font-mono-num">
                        {settings.language === 'bn' ? `${bnDigits(h.count)}/${bnDigits(h.target)}` : `${h.count}/${h.target}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 99 NAMES OF ALLAH + QUIZ ================= */}
      {subView === 'names' && (
        <div className="qg-enter qg-names space-y-5">
          {/* Name of the Day Banner */}
          <div
            className="rounded-3xl p-6 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 qg-mushaf-surface qg-premium-card qg-names-hero"
            style={{ borderColor: 'var(--qg-border-strong)' }}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <img decoding="async" src="/icons/names99.png" alt="" aria-hidden="true" width={56} height={56} className="w-14 h-14 object-contain shrink-0" style={{ filter: 'drop-shadow(0 4px 10px rgba(4,60,40,0.3))' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--qg-glow)' }}>
                  {strings.nameOfTheDay} · #{settings.language === 'bn' ? bnDigits(NAMES_OF_ALLAH[dailyNameIdx].number) : NAMES_OF_ALLAH[dailyNameIdx].number}
                </span>
              </div>
              <div className="flex items-baseline gap-4 flex-wrap">
                <span className="font-quran-uthmani text-4xl" style={{ color: 'var(--qg-gold-bright)' }}>
                  {NAMES_OF_ALLAH[dailyNameIdx].arabic}
                </span>
                <span className="text-lg font-semibold" style={{ color: 'var(--qg-text)' }}>
                  {translitInScript(NAMES_OF_ALLAH[dailyNameIdx].transliteration, settings.language)} —{' '}
                  {settings.language === 'bn'
                    ? NAMES_OF_ALLAH[dailyNameIdx].meaningBn
                    : NAMES_OF_ALLAH[dailyNameIdx].meaningEn}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => speakArabic(NAMES_OF_ALLAH[dailyNameIdx].arabic, 0.8, (settings as any).ttsVoice === 'female')}
                className="qg-names-listen"
              >
                <span className="qg-eq" aria-hidden="true">{[5,8,11,14,9].map((h,i)=>(<span key={i} className="qg-eq-bar" style={{height:h,animationDelay:`${i*0.11}s`}} />))}</span>
                <span className="qg-names-disc"><Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" strokeWidth={0} /></span>
                <span className="qg-names-label">{settings.language === 'bn' ? 'শুনুন' : 'Listen'}</span>
              </button>
              <button
                type="button"
                onClick={() => setNamesMode((m) => (m === 'browse' ? 'quiz' : 'browse'))}
                className="qg-names-listen qg-names-quiz"
              >
                <span className="qg-eq" aria-hidden="true">{[6,10,13,8].map((h,i)=>(<span key={i} className="qg-eq-bar" style={{height:h,animationDelay:`${i*0.11}s`}} />))}</span>
                <span className="qg-names-disc qg-names-disc-gold"><Trophy className="w-3.5 h-3.5" /></span>
                <span className="qg-names-label">{namesMode === 'browse' ? strings.quizMode : settings.language === 'bn' ? '৯৯ নাম দেখুন' : 'Browse 99'}</span>
              </button>
              <button
                type="button"
                onClick={playAllNames}
                className={`qg-names-listen qg-names-all ${playingAllNames ? 'qg-names-playing' : ''}`}
              >
                <span className="qg-eq" aria-hidden="true">{[5,8,11,14,9].map((h,i)=>(<span key={i} className="qg-eq-bar" style={{height:h,animationDelay:`${i*0.11}s`}} />))}</span>
                <span className="qg-names-disc">{playingAllNames ? <Pause className="w-3.5 h-3.5" fill="currentColor" strokeWidth={0} /> : <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" strokeWidth={0} />}</span>
                <span className="qg-names-label">{playingAllNames ? (settings.language === 'bn' ? 'বন্ধ করুন' : 'Stop') : (settings.language === 'bn' ? '৯৯ নাম সব শুনুন' : 'Listen All 99')}</span>
              </button>
            </div>
          </div>

          {namesMode === 'quiz' ? (
            <div
              className="relative overflow-hidden max-w-xl mx-auto rounded-3xl p-6 sm:p-8 border space-y-6 text-center"
              style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border-strong)' }}
            >
              {quizBurst > 0 && <QuizFireworks key={quizBurst} />}
              {quizWrongBurst > 0 && createPortal(
                <div key={quizWrongBurst} className="qg-wrong-flash" aria-hidden="true"
                  style={{ position: 'fixed', inset: 0, zIndex: 9997, pointerEvents: 'none',
                    background: 'radial-gradient(ellipse at 50% 45%, rgba(239,68,68,0.10), rgba(185,28,28,0.38) 78%, rgba(127,29,29,0.55))' }}>
                  <span className="qg-wrong-x" style={{ position: 'absolute', left: '50%', top: '42%', width: 92, height: 92,
                    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'linear-gradient(135deg,#ef4444,#b91c1c)', border: '3px solid rgba(255,255,255,0.85)',
                    boxShadow: '0 18px 44px rgba(185,28,28,0.55)' }}>
                    <X className="w-12 h-12" style={{ color: '#ffffff' }} strokeWidth={3} />
                  </span>
                </div>, document.body)}
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                {[
                  { label: settings.language === 'bn' ? '⭐ পয়েন্ট' : '⭐ Points', value: quizPoints, color: '#b45309', bg: 'rgba(245,197,66,0.16)' },
                  { label: settings.language === 'bn' ? '✓ সঠিক' : '✓ Correct', value: quizCorrectCount, color: '#047857', bg: 'rgba(16,185,129,0.14)' },
                  { label: settings.language === 'bn' ? '✗ ভুল' : '✗ Wrong', value: quizWrongCount, color: '#b91c1c', bg: 'rgba(239,68,68,0.12)' },
                  { label: settings.language === 'bn' ? '🔥 ধারাবাহিক' : '🔥 Streak', value: quizStreak, color: 'var(--qg-gold)', bg: 'var(--qg-gold-soft)' },
                  { label: settings.language === 'bn' ? '🏆 সেরা' : '🏆 Best', value: progress.namesQuizBest, color: 'var(--qg-text-muted)', bg: 'var(--qg-surface)' },
                ].map((c) => (
                  <span key={c.label} className="px-3 py-1.5 rounded-full border" style={{ color: c.color, backgroundColor: c.bg, borderColor: 'var(--qg-border)' }}>
                    {c.label}: {settings.language === 'bn' ? bnDigits(c.value) : c.value}
                  </span>
                ))}
              </div>
              <div key={quizRound} className="qg-quiz-next space-y-6">
              <div>
                <div className="font-quran-uthmani text-5xl" style={{ color: 'var(--qg-gold-bright)' }}>
                  {NAMES_OF_ALLAH[quizIdx].arabic}
                </div>
                <div className="mt-2 text-lg font-semibold" style={{ color: 'var(--qg-text)' }}>
                  {translitInScript(NAMES_OF_ALLAH[quizIdx].transliteration, settings.language)}
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--qg-text-muted)' }}>
                  {settings.language === 'bn' ? 'সঠিক অর্থটি বেছে নিন:' : 'Choose the authentic meaning:'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quizOptions.map((opt) => {
                  const isCorrectOpt = opt.number === NAMES_OF_ALLAH[quizIdx].number;
                  const picked = quizPicked === opt.number;
                  const revealed = quizPicked !== null;
                  const showGreen = revealed && isCorrectOpt;
                  const showRed = revealed && picked && !isCorrectOpt;
                  return (
                  <button
                    key={opt.number}
                    type="button"
                    disabled={revealed}
                    onClick={() => {
                      if (quizPicked !== null) return;
                      const isCorrect = isCorrectOpt;
                      const nextStreak = isCorrect ? quizStreak + 1 : 0;
                      setQuizPicked(opt.number);
                      setQuizStreak(nextStreak);
                      if (isCorrect) { setQuizPoints((v) => v + 10 + Math.min(quizStreak, 5) * 2); setQuizCorrectCount((v) => v + 1); }
                      else setQuizWrongCount((v) => v + 1);
                      playQuizSound(isCorrect);
                      if (isCorrect) setQuizBurst((v) => v + 1); else setQuizWrongBurst((v) => v + 1);
                      onRecordQuizResult(isCorrect, nextStreak);
                      setQuizFeedback({
                        correct: isCorrect,
                        message: isCorrect
                          ? (settings.language === 'bn' ? `মাশাআল্লাহ! সঠিক — ${NAMES_OF_ALLAH[quizIdx].meaningBn} (+২ জেমস)` : `MashaAllah! Correct — ${NAMES_OF_ALLAH[quizIdx].meaningEn} (+2 Gems)`)
                          : (settings.language === 'bn' ? `হয়নি — সঠিক অর্থ: ${NAMES_OF_ALLAH[quizIdx].meaningBn}` : `Not quite — meaning: ${NAMES_OF_ALLAH[quizIdx].meaningEn}`),
                      });
                      window.setTimeout(() => {
                        setQuizFeedback(null);
                        setQuizPicked(null);
                        setQuizIdx((prev) => {
                          let next = Math.floor(Math.random() * 99);
                          if (next === prev) next = (next + 1) % 99;
                          return next;
                        });
                        setQuizRound((v) => v + 1);
                      }, isCorrect ? 2700 : 2000);
                    }}
                    className={`min-h-[52px] px-4 rounded-2xl border-2 text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${showRed ? 'qg-quiz-shake' : showGreen ? 'qg-quiz-pop' : ''}`}
                    style={{
                      background: showGreen ? 'linear-gradient(135deg,#10b981,#047857)' : showRed ? 'linear-gradient(135deg,#ef4444,#b91c1c)' : 'var(--qg-surface)',
                      borderColor: showGreen ? '#34d399' : showRed ? '#f87171' : 'var(--qg-border)',
                      color: showGreen || showRed ? '#ffffff' : 'var(--qg-text)',
                      boxShadow: showGreen ? '0 8px 24px rgba(16,185,129,0.45)' : showRed ? '0 8px 24px rgba(239,68,68,0.4)' : 'none',
                      opacity: revealed && !showGreen && !showRed ? 0.55 : 1,
                      animation: showRed ? 'qgQuizShake 450ms ease-in-out' : showGreen ? 'qgQuizPop 450ms ease-out' : 'none',
                    }}
                  >
                    {showGreen && <Check className="w-5 h-5 shrink-0 qg-quiz-pop" />}
                    {showRed && <X className="w-5 h-5 shrink-0 qg-quiz-pop" />}
                    <span>{settings.language === 'bn' ? opt.meaningBn : opt.meaningEn}</span>
                  </button>
                  );
                })}
              </div>
              </div>
              {quizFeedback && (
                <div
                  className="rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 border qg-quiz-pop"
                  style={{
                    color: quizFeedback.correct ? '#047857' : '#b91c1c',
                    backgroundColor: quizFeedback.correct ? 'rgba(16,185,129,0.13)' : 'rgba(239,68,68,0.10)',
                    borderColor: quizFeedback.correct ? 'rgba(16,185,129,0.45)' : 'rgba(239,68,68,0.4)',
                    animation: 'qgQuizPop 400ms ease-out both',
                  }}
                >
                  {quizFeedback.correct
                    ? <Check className="w-5 h-5 shrink-0 qg-quiz-pop" />
                    : <X className="w-5 h-5 shrink-0 qg-quiz-pop" />}
                  {quizFeedback.message}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="qg-voice-row flex items-center gap-2.5 flex-wrap">
                <span className="qg-voice-label text-xs font-bold" style={{ color: 'var(--qg-text)' }}>{settings.language === 'bn' ? 'কণ্ঠ:' : 'Voice:'}</span>
                {([['male', settings.language === 'bn' ? 'পুরুষ' : 'Male', '👨'], ['female', settings.language === 'bn' ? 'মহিলা' : 'Female', '👩']] as const).map(([id,label,icon]) => {
                  const active = ((settings as any).ttsVoice || 'male') === id;
                  return (
                  <button key={id} type="button" aria-pressed={active}
                    onClick={() => { onUpdateSettings({ ttsVoice: id } as any); speakArabic(NAMES_OF_ALLAH[dailyNameIdx].arabic, 0.8, id === 'female'); }}
                    className={`qg-voice-pill ${active ? 'qg-voice-active' : ''}`}>
                    <span className="qg-voice-disc">{icon}</span>
                    <span>{label}</span>
                    <span className="qg-eq qg-eq-sm" aria-hidden="true">{[6,10,14,9].map((h,i)=>(<span key={i} className="qg-eq-bar" style={{height:h,animationDelay:`${i*0.11}s`}} />))}</span>
                    {active && <span className="qg-voice-check">✓</span>}
                  </button>
                  );
                })}
                <span className="text-[11px]" style={{ color: 'var(--qg-text-muted)' }}>{settings.language === 'bn' ? 'টিপ দিলেই ওই কণ্ঠে শোনাবে' : 'Tap to hear that voice'}</span>
              </div>
              <div className="relative max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--qg-text-subtle)' }} />
                <input
                  type="search"
                  value={namesSearch}
                  onChange={(e) => setNamesSearch(e.target.value)}
                  placeholder={settings.language === 'bn' ? '৯৯ নাম খুঁজুন…' : 'Search 99 Names…'}
                  className="qg-search qg-names-search w-full min-h-[42px] pl-10 pr-4 rounded-xl border text-sm bg-transparent outline-none"
                  style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border)', color: 'var(--qg-text)' }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredNames.map((n) => (
                  <button
                    key={n.number}
                    id={`name-card-${n.number}`}
                    type="button"
                    onClick={() => playNameAudio(n)}
                    className={`qg-name-card rounded-2xl p-4 border text-left flex items-center justify-between gap-3 cursor-pointer ${playingName === n.number ? 'qg-name-playing' : ''}`}
                    style={{ backgroundColor: playingName === n.number ? 'var(--qg-glow-soft)' : 'var(--qg-bg-elevated)', borderColor: playingName === n.number ? 'var(--qg-glow)' : 'var(--qg-border)' }}
                  >
                    <div className="min-w-0">
                      <span className="qg-name-num font-mono-num text-[11px]">
                        {settings.language === 'bn' ? bnDigits(n.number) : n.number}
                      </span>
                      <div className="font-semibold text-sm truncate" style={{ color: 'var(--qg-text)' }}>
                        {translitInScript(n.transliteration, settings.language)}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--qg-text-muted)' }}>
                        {settings.language === 'bn' ? n.meaningBn : n.meaningEn}
                      </div>
                    </div>
                    <span className="qg-name-arabic font-quran-uthmani text-2xl shrink-0">
                      {n.arabic}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Full-Screen Fajr Alarm Wake Challenge Overlay */}
      {alarmActive && (
        <div
          role="dialog"
          aria-label={settings.language === 'bn' ? 'ফজর অ্যালার্ম চ্যালেঞ্জ' : 'Fajr Alarm Challenge'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020a08]/95 backdrop-blur-md"
        >
          <div
            className="qg-alarm-card w-full max-w-md rounded-3xl p-7 border text-center space-y-5"
            style={{
              backgroundColor: '#061f18',
              borderColor: '#5ef2a5',
              boxShadow: '0 0 40px rgba(94, 242, 165, 0.28)',
            }}
          >
            <div className="flex justify-start">
              <button
                type="button"
                onClick={closeWakeChallenge}
                aria-label={settings.language === 'bn' ? 'ফিরে যান' : 'Back'}
                className="qg-alarm-back inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full text-sm font-bold cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {({ bn: 'ফিরে যান', ru: 'Назад', es: 'Atrás', ur: 'واپس', hi: 'वापस', id: 'Kembali', tr: 'Geri', fr: 'Retour', ms: 'Kembali', ar: 'رجوع' } as Record<string, string>)[settings.language] || 'Back'}
              </button>
            </div>
            <div className="qg-alarm-title font-display text-3xl font-semibold text-[#f1f5ee]">
              {settings.language === 'bn' ? 'ঘুমের চেয়ে নামাজ উত্তম' : 'Prayer is better than sleep'}
            </div>
            <p className="qg-alarm-sub text-sm text-[#93b0a3]">{strings.dismissAlarm}</p>

            {settings.fajrChallenge === 'math' && (
              <div className="space-y-3">
                <div className="font-mono-num text-3xl font-semibold text-[#5ef2a5]">
                  {mathA} + {mathB} = ?
                </div>
                <input
                  type="number"
                  value={challengeInput}
                  onChange={(e) => setChallengeInput(e.target.value)}
                  placeholder={settings.language === 'bn' ? 'উত্তর লিখুন' : 'Enter answer'}
                  className="qg-alarm-input w-full min-h-[46px] rounded-xl border border-[#d8b268]/40 bg-transparent px-4 text-center font-mono-num text-lg text-[#f1f5ee] outline-none"
                />
              </div>
            )}

            {settings.fajrChallenge === 'phrase' && (
              <div className="space-y-3">
                <p className="text-sm text-[#d8b268]">
                  {settings.language === 'bn' ? 'লিখুন:' : 'Type:'} <strong className="font-semibold">Alhamdulillah</strong>
                </p>
                <input
                  type="text"
                  value={challengeInput}
                  onChange={(e) => setChallengeInput(e.target.value)}
                  placeholder="Alhamdulillah"
                  className="qg-alarm-input w-full min-h-[46px] rounded-xl border border-[#d8b268]/40 bg-transparent px-4 text-center text-base text-[#f1f5ee] outline-none"
                />
              </div>
            )}

            {settings.fajrChallenge === 'shake' && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(22);
                  setShakeCount((c) => c + 1);
                }}
                className="w-full py-5 rounded-2xl border border-[#5ef2a5]/50 text-[#5ef2a5] font-semibold text-base cursor-pointer"
              >
                {settings.language === 'bn' ? `ঝাঁকান / ট্যাপ করুন (${bnDigits(Math.min(5, shakeCount))} / ${bnDigits(5)})` : `Shake / Tap (${Math.min(5, shakeCount)} / 5)`}
              </button>
            )}

            {challengeError && (
              <p className="text-xs text-[#d8b268]">{challengeError}</p>
            )}

            <button
              type="button"
              onClick={dismissWakeChallenge}
              className="w-full min-h-[48px] rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: '#5ef2a5', color: '#041410' }}
            >
              <Check className="w-4 h-4" />
              {settings.language === 'bn' ? 'আমি জেগেছি — অ্যালার্ম বন্ধ করুন' : 'I’m Awake — Dismiss Alarm'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
