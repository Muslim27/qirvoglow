import React, { useEffect, useRef, useState } from 'react';
import { playCountTick } from '../lib/sound';

/** Voice icons: modest, faceless figures (prayer cap + beard / full niqab). */
export const VoiceMaleIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
    <circle cx="24" cy="24" r="24" fill="#0c5a42" />
    <path d="M7 48c1-10 8-14 17-14s16 4 17 14z" fill="#f6efdc" />
    <path d="M22 36h4v12h-4z" fill="#d8b268" />
    <ellipse cx="24" cy="22" rx="10" ry="11" fill="#e8b98a" />
    <path d="M14 22c0 12 5 16 10 16s10-4 10-16c-2 4-4 5-10 5s-8-1-10-5z" fill="#3b2a1e" />
    <path d="M13.500 19c0-9 4.500-13 10.500-13s10.500 4 10.500 13c-6-3-15-3-21 0z" fill="#fffaf0" />
    <path d="M14 17.500c6-2.600 14-2.600 20 0" stroke="#d8b268" strokeWidth="1.600" fill="none" />
  </svg>
);

export const VoiceFemaleIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
    <circle cx="24" cy="24" r="24" fill="#d8b268" />
    <path d="M24 5c-9 0-14 7-14 16 0 6-1 11-5 17 4 6 11 10 19 10s15-4 19-10c-4-6-5-11-5-17 0-9-5-16-14-16z" fill="#0b3d2e" />
    <path d="M15.500 20.500c2-6 15-6 17 0 .3 2-.4 3.200-1.500 3.200-4.500-1.600-9.500-1.600-14 0-1.100 0-1.800-1.200-1.500-3.200z" fill="#1d6a50" />
    <path d="M17 24c4.500-1.600 9.500-1.600 14 0 1 8-2 16-7 22-5-6-8-14-7-22z" fill="#0f4c39" />
    <path d="M13.500 20c1-7 5-10.500 10.500-10.500S33.500 13 34.500 20" stroke="#f2d89d" strokeWidth="1.400" fill="none" />
  </svg>
);

const SECONDS = 6;

/** Per-question countdown. Pauses while the quiz is not on screen, so it
 *  never answers (or buzzes) from a hidden tab. */
export const QuizTimer: React.FC<{ stopped: boolean; hold: boolean; bn: boolean; resumeLabel: string; onTimeout: () => void; onResume: () => void }> = ({ stopped, hold, bn, resumeLabel, onTimeout, onResume }) => {
  const [left, setLeft] = useState(SECONDS * 1000);
  const box = useRef<HTMLDivElement | null>(null);
  const fire = useRef(onTimeout);
  fire.current = onTimeout;
  const done = useRef(false);
  useEffect(() => {
    if (stopped || hold) return;
    let last = Date.now();
    const id = window.setInterval(() => {
      const t = Date.now();
      const step = Math.min(300, t - last);
      last = t;
      const el = box.current;
      if (!el || document.hidden || getComputedStyle(el).visibility === 'hidden') return;
      setLeft((v) => Math.max(0, v - step));
    }, 100);
    return () => window.clearInterval(id);
  }, [stopped, hold]);
  useEffect(() => {
    if (left <= 0 && !stopped && !done.current) { done.current = true; fire.current(); }
  }, [left, stopped]);
  const sec = Math.ceil(left / 1000);
  useEffect(() => {
    const el = box.current;
    if (stopped || hold || sec <= 0 || !el || document.hidden || getComputedStyle(el).visibility === 'hidden') return;
    playCountTick(sec <= 2);
  }, [sec, hold]);
  return (
    <div ref={box} className={`qgx-timer${sec <= 2 ? ' qgx-timer-low' : ''}`}>
      {hold && !stopped ? (
        <button type="button" className="qgx-timer-go" onClick={onResume}>▶ {resumeLabel}</button>
      ) : (
        <>
          <span className="qgx-timer-num">{bn ? String(sec).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : sec}</span>
          <span className="qgx-timer-track"><span style={{ width: `${(left / (SECONDS * 1000)) * 100}%` }} /></span>
        </>
      )}
    </div>
  );
};

/** Sky medallions for the five prayers on the home card. */
export const PrayerArt: React.FC<{ n: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' }> = ({ n }) => {
  const sky = { fajr: ['#1d3b6e', '#f2a65a'], dhuhr: ['#2f8fd8', '#bfe6ff'], asr: ['#e8913a', '#ffe0a3'], maghrib: ['#5b2a6e', '#f0704a'], isha: ['#07122e', '#233a73'] }[n];
  const id = `qgh-sky-${n}`;
  return (
    <svg viewBox="0 0 44 44" width="100%" height="100%" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient></defs>
      <circle cx="22" cy="22" r="22" fill={`url(#${id})`} />
      {(n === 'fajr' || n === 'maghrib') && (
        <>
          <path d="M12 29a10 10 0 0 1 20 0z" fill="#ffe08a" />
          <path d="M22 9v6M10 15l4 4M34 15l-4 4" stroke="#fff3cf" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 30h34M11 35h22" stroke="#fff8e7" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {(n === 'dhuhr' || n === 'asr') && (
        <>
          <circle cx="22" cy={n === 'asr' ? 25 : 22} r="8" fill="#ffd23f" />
          <g stroke="#fff6cf" strokeWidth="2.200" strokeLinecap="round" transform={n === 'asr' ? 'translate(0 3)' : undefined}>
            <path d="M22 7v4M22 33v4M7 22h4M33 22h4M11.500 11.500l2.800 2.800M29.700 29.700l2.800 2.800M32.500 11.500l-2.800 2.800M14.300 29.700l-2.800 2.800" />
          </g>
        </>
      )}
      {n === 'isha' && (
        <>
          <path d="M24 10a13 13 0 1 0 10 20A11 11 0 0 1 24 10z" fill="#f2d89d" />
          <path d="M32 10l1.300 3 3.200.3-2.400 2.100.7 3.200-2.800-1.700-2.800 1.700.7-3.200-2.400-2.100 3.200-.3z" fill="#fff" />
          <circle cx="11" cy="13" r="1.300" fill="#fff" /><circle cx="36" cy="26" r="1" fill="#fff" />
        </>
      )}
    </svg>
  );
};

/** Gold divider with a centre jewel. */
export const GoldRule: React.FC = () => (
  <div className="qgh-rule" aria-hidden="true"><i /><b /><i /></div>
);
