import React, { useEffect, useRef, useState } from 'react';

/** Looping number wheel. The frame stays still in the middle; whatever stops
 *  under it is the choice. Drag, flick, tap a number, or use the arrows. */
const ROW = 52;
const mod = (v: number, n: number) => ((v % n) + n) % n;

type Props = { count: number; index: number; onChange: (i: number) => void; text: (i: number) => string; name: string };

export function QgWheel({ count, index, onChange, text, name }: Props) {
  const [pos, setPos] = useState(index);
  const posRef = useRef(index);
  const goal = useRef(index);
  const raf = useRef(0);
  const drag = useRef<{ y: number; start: number; moved: number; trail: [number, number][] } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const place = (p: number) => {
    posRef.current = p;
    setPos(p);
    onChange(mod(Math.round(p), count));
  };
  const glide = (to: number) => {
    cancelAnimationFrame(raf.current);
    goal.current = to;
    const from = posRef.current;
    const began = performance.now();
    const ms = Math.min(420, 150 + Math.abs(to - from) * 30);
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - began) / ms));
      place(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); glide(Math.round(goal.current) + Math.sign(e.deltaY)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(raf.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, start: posRef.current, moved: 0, trail: [[e.timeStamp, e.clientY]] };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y));
    d.trail = [...d.trail.filter(([t]) => e.timeStamp - t < 100), [e.timeStamp, e.clientY]];
    place(d.start - (e.clientY - d.y) / ROW);
    goal.current = Math.round(posRef.current);
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.moved < 6) {
      // A tap: bring the tapped row to the middle.
      const r = e.currentTarget.getBoundingClientRect();
      glide(Math.round(posRef.current + (e.clientY - (r.top + r.height / 2)) / ROW));
      return;
    }
    const [t0, y0] = d.trail[0];
    const speed = e.timeStamp - t0 > 0 ? (e.clientY - y0) / (e.timeStamp - t0) : 0; // px per ms
    // Only a real flick carries on; a slow drag stops exactly where it was left.
    const fling = Math.abs(speed) > 0.6 ? Math.max(-12, Math.min(12, (-speed * 160) / ROW)) : 0;
    glide(Math.round(posRef.current + fling));
  };

  const mid = Math.round(pos);
  return (
    <div className="qgw">
      <button type="button" className="qgw-arrow" aria-label={`${name} −`} onClick={() => glide(Math.round(goal.current) - 1)}>▲</button>
      <div
        ref={box}
        className="qgw-view"
        role="spinbutton"
        aria-label={name}
        aria-valuenow={mod(mid, count)}
        aria-valuetext={text(mod(mid, count))}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {[-3, -2, -1, 0, 1, 2, 3].map((k) => {
          const i = mid + k;
          const off = i - pos;
          const far = Math.min(1, Math.abs(off) / 2.4);
          return (
            <span
              key={i}
              className={`qgw-row${Math.abs(off) < 0.5 ? ' is-mid' : ''}`}
              data-v={mod(i, count)}
              style={{ transform: `translateY(${off * ROW}px) scale(${1 - far * 0.34})`, opacity: 1 - far * 0.8 }}
            >
              {text(mod(i, count))}
            </span>
          );
        })}
      </div>
      <button type="button" className="qgw-arrow" aria-label={`${name} +`} onClick={() => glide(Math.round(goal.current) + 1)}>▼</button>
    </div>
  );
}
