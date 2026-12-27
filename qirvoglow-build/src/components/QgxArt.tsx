import React, { useEffect, useRef, useState } from 'react';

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

const SECONDS = 5;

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
