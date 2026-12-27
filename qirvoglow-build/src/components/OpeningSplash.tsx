import React, { useEffect, useRef, useState } from 'react';

interface OpeningSplashProps {
  isReturnLaunch: boolean;
  skipLabel: string;
  tagline: string;
  onComplete: () => void;
}

const LETTERS = 'QirvoGlow'.split('');
const PARTICLES = [
  { left: '34%', delay: '0.2s', dur: '2.2s', size: 3 },
  { left: '41%', delay: '0.45s', dur: '2.5s', size: 4 },
  { left: '46%', delay: '0.1s', dur: '2.0s', size: 2.5 },
  { left: '50%', delay: '0.35s', dur: '2.4s', size: 5 },
  { left: '54%', delay: '0.15s', dur: '2.3s', size: 3 },
  { left: '59%', delay: '0.5s', dur: '2.6s', size: 4 },
  { left: '66%', delay: '0.3s', dur: '2.1s', size: 3 },
];

// Restored exactly from the v40 APK bundled code at Sheikh's request:
// closed Quran book opens in 3D, light rays + particles rise, star emblem,
// QirvoGlow letters reveal one by one. First launch 5s, return 2.6s.
export const OpeningSplash: React.FC<OpeningSplashProps> = ({ isReturnLaunch, skipLabel, tagline, onComplete }) => {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'radiant' | 'leaving'>('closed');
  const [wordIdx, setWordIdx] = useState(-1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const doneRef = useRef(false);
  // Cold launch: the inline boot frame already started the book-arrive
  // animation at first paint. Continue it seamlessly (negative delay)
  // instead of restarting, so tap -> animation is one motion like Replay.
  const arriveDelayRef = useRef<number | null>(null);
  if (arriveDelayRef.current === null) {
    const bootAt = (window as any).__qgBootAt as number | undefined;
    arriveDelayRef.current = bootAt ? -Math.min(1100, Math.max(0, performance.now() - bootAt)) : 0;
    (window as any).__qgBootAt = 0; // replay later starts fresh
  }

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; }
    setPhase('leaving');
    window.setTimeout(onComplete, 340);
  };

  useEffect(() => {
    const timers = [
      // Sequence: book arrives first, then slowly opens, then name shines.
      window.setTimeout(() => setPhase('opening'), 950),
      window.setTimeout(() => setPhase('radiant'), 2350),
      // Safety fallback if audio fails: never trap user on splash.
      window.setTimeout(finish, 12000),
    ];
    const audio = new Audio('/audio/opening-alaq.mp3');
    // Play on the phone's MEDIA stream at the phone's own media volume:
    // element volume stays 1 because Android already applies STREAM_MUSIC
    // volume to WebView audio — scaling here too made it near-inaudible
    // (double attenuation). Notification/ring sound off must NOT silence
    // it, and with headphones it must be audible even in silent mode.
    // Only silent/vibrate + no headphones stays muted on the speaker
    // (mosque guard); the bridge decides. Sheikh's order 2026-12-22.
    audio.volume = 1;
    audio.muted = false;
    try {
      const bridge = (window as any).QirvoBridge;
      if (bridge?.shouldPlayOpeningAudio) {
        audio.muted = !bridge.shouldPlayOpeningAudio();
      }
    } catch { audio.muted = false; }
    audioRef.current = audio;
    audio.addEventListener('ended', finish);
    audio.addEventListener('timeupdate', () => {
      const d = audio.duration || 10.35;
      setWordIdx(Math.min(8, Math.floor((audio.currentTime / d) * 9)));
    });
    audio.play().catch(() => {
      // Autoplay blocked fallback: start on first tap anywhere.
      const start = () => { audio.play().catch(() => {}); };
      window.addEventListener('pointerdown', start, { once: true });
    });
    return () => {
      timers.forEach(clearTimeout);
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = phase !== 'closed';
  const radiant = phase === 'radiant' || phase === 'leaving';
  const AYAH1 = [['ٱقْرَأْ', 'بِٱسْمِ'], ['رَبِّكَ', 'ٱلَّذِى'], ['خَلَقَ']];
  const AYAH2 = [['خَلَقَ'], ['ٱلْإِنسَٰنَ', 'مِنْ'], ['عَلَقٍ']];
  // Ruled mushaf pages exactly like Sheikh's reference: thin ruled lines,
  // tilawat Arabic written INSIDE the gaps between lines, lighting word by word.
  const pageWords = (rows: string[][], startIdx: number, marker: string) => {
    let counter = startIdx;
    const total = rows.flat().length;
    const lineWidths = ['92%', '100%', '84%', '66%'];
    const ruledLine = (i: number) => (
      <span key={`line-${i}`} aria-hidden="true" className="block h-[6px] rounded-full mx-auto shrink-0"
        style={{
          width: lineWidths[i],
          background: 'linear-gradient(90deg, rgba(126,158,143,0.18), rgba(126,158,143,0.48) 16%, rgba(126,158,143,0.48) 84%, rgba(126,158,143,0.18))',
          transformOrigin: 'right center',
          animation: `qgRuleDraw 800ms cubic-bezier(0.22,1,0.36,1) ${i * 180}ms both`,
        }} />
    );
    return (
      <div className="relative h-full w-full px-[13px] py-[13px] flex flex-col justify-between">
        {rows.map((row, r) => (
          <React.Fragment key={r}>
            {ruledLine(r)}
            <div dir="rtl" lang="ar" className="relative flex items-center justify-center gap-x-1.5 h-[34px] shrink-0"
              style={{ fontFamily: "'Scheherazade New','Amiri Quran',serif" }}>
              {row.map((w) => {
                const wi = counter++;
                const active = wi === wordIdx;
                const done = wi < wordIdx;
                return (
                  <span key={wi} className="relative inline-block text-[19px] leading-[1.6] font-semibold transition-all duration-300"
                    style={{
                      color: active ? '#059669' : done ? '#0c3d2d' : 'rgba(12,61,45,0.28)',
                      textShadow: active ? '0 0 12px rgba(16,185,129,0.95), 0 0 4px rgba(16,185,129,0.7)' : '0 1px 0 rgba(255,252,240,0.9)',
                      transform: active ? 'translateY(-1px) scale(1.12)' : 'none',
                    }}>{w}</span>
                );
              })}
              {r === rows.length - 1 && (
                <span className="relative inline-flex items-center justify-center text-[13px] font-bold leading-[1.6] transition-all duration-300"
                  style={{
                    color: '#92600a', opacity: wordIdx >= startIdx + total - 1 ? 1 : 0.3,
                    textShadow: wordIdx >= startIdx + total - 1 ? '0 0 10px rgba(216,178,104,0.9)' : 'none',
                    animation: wordIdx >= startIdx + total - 1 ? 'qgMarkerPop 550ms ease-out both' : 'none',
                  }}>﴿{marker}﴾</span>
              )}
            </div>
          </React.Fragment>
        ))}
        {ruledLine(3)}
      </div>
    );
  };

  const coverEmblem = (flipped: boolean) => (
    <div className="h-full w-full" style={flipped ? { transform: 'rotateY(180deg)' } : undefined}>
              <div className="h-full w-full relative flex flex-col items-center justify-center"
                style={{ background: 'radial-gradient(circle at 50% 42%, rgba(216,178,104,0.20), transparent 62%)' }}>
                <div className="absolute inset-[7px] rounded-[5px] pointer-events-none" style={{ border: '1.4px solid rgba(216,178,104,0.75)' }} />
                <div className="absolute inset-[11px] rounded-[4px] pointer-events-none" style={{ border: '0.7px solid rgba(216,178,104,0.45)' }} />
                <svg viewBox="0 0 100 100" className="w-[104px] h-[104px]" fill="none" aria-label="Quran emblem"
                  style={{ filter: 'drop-shadow(0 0 10px rgba(216,178,104,0.55))' }}>
                  <rect x="24" y="24" width="52" height="52" stroke="#d8b268" strokeWidth="2" />
                  <rect x="24" y="24" width="52" height="52" stroke="#d8b268" strokeWidth="2" transform="rotate(45 50 50)" />
                  <circle cx="50" cy="50" r="25" stroke="#f2d89d" strokeWidth="1.6" fill="rgba(4,20,16,0.55)" />
                  <circle cx="50" cy="50" r="20.5" stroke="rgba(216,178,104,0.6)" strokeWidth="0.8" />
                  {/* light rays rising from the open Quran */}
                  <g stroke="#5ef2a5" strokeWidth="1.7" strokeLinecap="round" opacity="0.95">
                    <path d="M50 30 L50 38" /><path d="M38 34 L42 41" /><path d="M62 34 L58 41" />
                    <path d="M31 43 L38 46" /><path d="M69 43 L62 46" />
                  </g>
                  <circle cx="50" cy="42" r="4.5" fill="#5ef2a5" />
                  <circle cx="50" cy="42" r="8" fill="rgba(94,242,165,0.22)" />
                  {/* open Quran: two pages with written lines */}
                  <path d="M50 52 Q41 46 31 49 L31 68 Q41 65 50 71 Q59 65 69 68 L69 49 Q59 46 50 52 Z" stroke="#f2d89d" strokeWidth="2" fill="rgba(242,216,157,0.20)" strokeLinejoin="round" />
                  <path d="M50 52 L50 71" stroke="#f2d89d" strokeWidth="1.6" />
                  <g stroke="#f2d89d" strokeWidth="1.3" strokeLinecap="round" opacity="0.9">
                    <path d="M35 54 Q42 52 46 55" /><path d="M35 59 Q42 57 46 60" /><path d="M35 64 Q42 62 46 65" />
                    <path d="M54 55 Q58 52 65 54" /><path d="M54 60 Q58 57 65 59" /><path d="M54 65 Q58 62 65 64" />
                  </g>
                  {/* rehal stand */}
                  <path d="M36 74 L64 74 M41 74 L38 79 M59 74 L62 79" stroke="#d8b268" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <div dir="rtl" lang="ar" className="mt-2 text-[23px] font-bold leading-[1.5]"
                  style={{ color: '#f2d89d', fontFamily: "'Scheherazade New','Amiri Quran',serif", textShadow: '0 0 12px rgba(216,178,104,0.7)' }}>
                  ٱلْقُرْآن ٱلْكَرِيم
                </div>
              </div>
    </div>
  );

  return (
    <div
      role="dialog" aria-label="QirvoGlow"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none transition-opacity duration-300"
      style={{
        background: 'radial-gradient(ellipse at 50% 48%, #0a2d22 0%, #041410 56%, #020806 100%)',
        opacity: phase === 'leaving' ? 0 : 1,
      }}
    >

      {/* 6.4.8: night sky, crescent, mosque skyline, golden frame, progress */}
      <div className="qgx-sky" aria-hidden="true">
        {Array.from({ length: 34 }).map((_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 62}%`, width: 1.5 + (i % 3), height: 1.5 + (i % 3), animationDelay: `${(i % 9) * 0.27}s` }} />
        ))}
        <b className="qgx-shoot" />
      </div>
      <svg className="qgx-moon" viewBox="0 0 60 60" aria-hidden="true"><path d="M38 6a25 25 0 1 0 16 40A21 21 0 0 1 38 6z" fill="#f2d89d" /><path d="M48 16l2.2 5 5.300.6-4 3.600 1.100 5.300-4.600-2.700-4.700 2.700 1.200-5.300-4-3.600 5.300-.6z" fill="#fff3cf" /></svg>
      <div className="qgx-frame" aria-hidden="true" />
      <svg className="qgx-skyline" viewBox="0 0 360 80" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <path d="M0 80V66H12V30Q12 24 17 16Q22 24 22 30V66H34V54Q34 42 56 32Q78 42 78 54V62H92V52Q92 38 116 28L122 24V66H132V44Q132 24 164 14Q176 19 180 14Q184 19 196 14Q228 24 228 44V66H238V24L244 28Q268 38 268 52V62H282V54Q282 42 304 32Q326 42 326 54V66H338V30Q338 24 343 16Q348 24 348 30V66H360V80Z" fill="#06231a" stroke="rgba(216,178,104,.7)" strokeWidth="1.2" />
        {[56, 106, 164, 180, 196, 254, 304].map((x) => (
          <path key={x} d={`M${x - 4} 76V66q0-5 4-8 4 3 4 8v10z`} fill="#f2d89d" opacity=".85" />
        ))}
      </svg>
      {['qgx-lamp-a', 'qgx-lamp-b'].map((c) => (
        <svg key={c} className={`qgx-lamp ${c}`} viewBox="0 0 30 90" aria-hidden="true">
          <path d="M15 0V40" stroke="#d8b268" strokeWidth="1" />
          <path d="M9 46q6-9 12 0z" fill="#d8b268" />
          <path d="M9 46h12l4 13-6 16h-8L5 59z" fill="rgba(242,216,157,.25)" stroke="#f2d89d" strokeWidth="1.4" />
          <ellipse cx="15" cy="60" rx="4" ry="7" fill="#ffe9ab" />
          <path d="M11 75h8l-4 8z" fill="#d8b268" />
        </svg>
      ))}
      {radiant && <span className="qgx-burst" aria-hidden="true" />}
      <span className="qgx-progress" aria-hidden="true"><span style={{ width: `${Math.max(6, ((wordIdx + 1) / 9) * 100)}%` }} /></span>

      <div className="relative flex items-center justify-center" style={{ width: 360, height: 320, perspective: 1000 }}>
        <div
          className="absolute bottom-14 w-60 h-52 pointer-events-none transition-all duration-700 ease-out"
          style={{
            opacity: open ? 1 : 0,
            transform: open ? 'scaleY(1) scaleX(1)' : 'scaleY(0.15) scaleX(0.5)',
            transformOrigin: '50% 100%',
            WebkitMaskImage: 'radial-gradient(closest-side, #000 45%, transparent 100%)',
            maskImage: 'radial-gradient(closest-side, #000 45%, transparent 100%)',
            background: 'conic-gradient(from 180deg at 50% 100%, transparent 132deg, rgba(94,242,165,0.22) 160deg, rgba(242,216,157,0.34) 180deg, rgba(94,242,165,0.22) 200deg, transparent 228deg)',
          }}
        />
        {open && PARTICLES.map((p, i) => (
          <span
            key={i} className="absolute bottom-16 rounded-full pointer-events-none"
            style={{
              left: p.left, width: p.size, height: p.size,
              background: i % 2 === 0 ? '#5ef2a5' : '#f2d89d',
              boxShadow: i % 2 === 0 ? '0 0 10px #5ef2a5' : '0 0 10px #f2d89d',
              animation: `qgParticleFloat ${p.dur} ease-out ${p.delay} infinite`,
            }}
          />
        ))}
        <div
          className="absolute top-2 flex items-center justify-center transition-all duration-700 ease-out"
          style={{ opacity: radiant ? 1 : 0, transform: radiant ? 'translateY(0) scale(1)' : 'translateY(34px) scale(0.55)' }}
        >
          <div className="relative flex items-center justify-center">
            <span aria-hidden="true" className="absolute w-[86px] h-[86px] rounded-full pointer-events-none"
              style={{ border: '1.6px solid rgba(216,178,104,0.28)', borderTopColor: '#f2d89d', borderRightColor: 'rgba(94,242,165,0.85)', boxShadow: '0 0 18px rgba(94,242,165,0.35), inset 0 0 14px rgba(216,178,104,0.18)', animation: 'qgOrbitSpin 5.5s linear infinite' }}>
              <span className="absolute -top-[4px] left-1/2 -translate-x-1/2 w-[7px] h-[7px] rounded-full" style={{ background: '#5ef2a5', boxShadow: '0 0 12px #5ef2a5' }} />
            </span>
            <span aria-hidden="true" className="absolute w-[102px] h-[102px] rounded-full pointer-events-none"
              style={{ border: '1px dashed rgba(94,242,165,0.35)', animation: 'qgOrbitSpinRev 11s linear infinite' }}>
              <span className="absolute top-1/2 -right-[3px] -translate-y-1/2 w-[5px] h-[5px] rounded-full" style={{ background: '#f2d89d', boxShadow: '0 0 10px #f2d89d' }} />
            </span>
          <div
            className="relative w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle, rgba(94,242,165,0.26), rgba(4,20,16,0.92))',
              border: '1px solid rgba(216,178,104,0.55)',
              boxShadow: '0 0 30px rgba(94,242,165,0.38), 0 0 12px rgba(216,178,104,0.35)',
            }}
          >
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <path d="M20 5L23.5 14.5L33 18L23.5 21.5L20 31L16.5 21.5L7 18L16.5 14.5L20 5Z" fill="#f2d89d" />
              <circle cx="20" cy="18" r="3.5" fill="#5ef2a5" />
            </svg>
          </div>
          </div>
        </div>

        <div className="relative mt-24 flex items-center justify-center" style={{ width: 344, height: 198, transformStyle: 'preserve-3d', animation: 'qgBookArrive 1100ms cubic-bezier(0.16,1,0.3,1) both', animationDelay: `${arriveDelayRef.current}ms` }}>
          <div
            className="absolute -inset-6 rounded-full pointer-events-none transition-opacity duration-700"
            style={{
              opacity: open ? 0.9 : 0.25,
              background: 'radial-gradient(ellipse, rgba(94,242,165,0.34), rgba(216,178,104,0.16) 45%, transparent 72%)',
            }}
          />
          <div
            className="absolute right-1/2 translate-x-full w-[168px] h-[188px] rounded-r-lg border border-[#d8b268]/60 overflow-hidden transition-all duration-[1700ms]"
            style={{
              background: open ? 'linear-gradient(270deg, #f3ebd3 0%, #dcfbe8 100%)' : 'linear-gradient(135deg, #0b3a2b, #051c15)',
              boxShadow: open ? 'inset 8px 0 18px rgba(4,20,16,0.28)' : '0 10px 28px rgba(0,0,0,0.65)',
              transform: open ? 'rotateY(-12deg)' : 'rotateY(0deg)', transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)',
            }}
          >
            {open ? pageWords(AYAH1, 0, '١') : (
              coverEmblem(false)
            )}
          </div>
          <div
            className="absolute left-1/2 -translate-x-full w-[168px] h-[188px] rounded-l-lg border border-[#d8b268]/70 overflow-hidden transition-all duration-[1700ms]"
            style={{
              transformOrigin: 'right center',
              transform: open ? 'rotateY(14deg) scaleX(1)' : 'rotateY(172deg) scaleX(0.95)', transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)',
              background: open ? 'linear-gradient(90deg, #f3ebd3 0%, #dcfbe8 100%)' : 'linear-gradient(135deg, #0d4332, #062119)',
              boxShadow: open ? 'inset -8px 0 18px rgba(4,20,16,0.28)' : '0 10px 28px rgba(0,0,0,0.65)',
            }}
          >
            {open ? pageWords(AYAH2, 5, '٢') : coverEmblem(true)}
          </div>
          <div
            className="relative z-10 w-[6px] h-[190px] rounded-full"
            style={{
              background: 'linear-gradient(180deg, #5ef2a5 0%, #d8b268 45%, #8c6623 100%)',
              boxShadow: open ? '0 0 18px rgba(94,242,165,0.85)' : '0 0 8px rgba(216,178,104,0.45)',
            }}
          />
        </div>
      </div>

      <h1 className="mt-6 font-display text-4xl sm:text-5xl font-semibold tracking-wider flex items-center" aria-label="QirvoGlow">
        {LETTERS.map((ch, i) => (
          <span
            key={i} className="inline-block"
            style={{
              opacity: radiant ? 1 : 0,
              color: i >= 5 ? '#5ef2a5' : '#f2d89d',
              textShadow: i >= 5
                ? '0 0 22px rgba(94,242,165,0.68), 0 0 8px rgba(94,242,165,0.45)'
                : '0 0 18px rgba(216,178,104,0.35)',
              animation: radiant
                ? `qgLetterReveal 520ms cubic-bezier(0.16, 1, 0.3, 1) ${(LETTERS.length - 1 - i) * (isReturnLaunch ? 25 : 70)}ms both, qgNameShine 2.4s ease-in-out ${0.7 + (LETTERS.length - 1 - i) * 0.12}s infinite`
                : 'none',
            }}
          >
            {ch}
          </span>
        ))}
      </h1>
      <p
        className="mt-3 text-sm tracking-wide transition-all duration-500"
        style={{ color: '#9fc0b1', opacity: radiant ? 1 : 0, transform: radiant ? 'translateY(0)' : 'translateY(6px)' }}
      >
        {tagline}
      </p>
      <span className="qgx-splash-rule" aria-hidden="true" style={{ opacity: radiant ? 1 : 0 }}><i />✦<i /></span>
      <p dir="rtl" lang="ar" className="mt-2 px-6 text-center text-[28px] leading-[1.9] transition-all duration-700"
        style={{ opacity: radiant ? 1 : 0, fontFamily: "'Scheherazade New','Amiri Quran',serif" }}>
        {['ٱقْرَأْ','بِٱسْمِ','رَبِّكَ','ٱلَّذِى','خَلَقَ','﴿١﴾','خَلَقَ','ٱلْإِنسَٰنَ','مِنْ','عَلَقٍ','﴿٢﴾'].map((w, i) => {
          const wi = i < 5 ? i : i === 5 ? -2 : i === 10 ? -3 : i - 1;
          const active = wi === wordIdx;
          const done = wi >= 0 && wi < wordIdx;
          return (
            <span key={i} className="inline-block mx-1 transition-all duration-300" style={wi < 0 ? {
              color: '#f2d89d', fontSize: 24, fontWeight: 700,
              textShadow: '0 0 18px rgba(216,178,104,0.85)',
              opacity: (wi === -2 ? wordIdx >= 4 : wordIdx >= 8) ? 1 : 0.25,
              animation: (wi === -2 ? wordIdx >= 4 : wordIdx >= 8) ? 'qgMarkerPop 550ms ease-out both' : 'none',
            } : {
              color: active ? '#5ef2a5' : done ? '#f2d89d' : 'rgba(242,216,157,0.38)',
              textShadow: active ? '0 0 26px rgba(94,242,165,0.95),0 0 10px rgba(94,242,165,0.7)' : done ? '0 0 14px rgba(216,178,104,0.55)' : 'none',
              transform: active ? 'translateY(-3px) scale(1.14)' : 'none',
              opacity: wordIdx < 0 ? 0.35 : 1,
            }}>{w}</span>
          );
        })}
      </p>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); finish(); }}
        className="qgx-skip text-sm font-semibold rounded-full border border-[#d8b268]/70 text-[#f2d89d] bg-white/10 cursor-pointer z-10"
      >
        {skipLabel}
      </button>
    </div>
  );
};
