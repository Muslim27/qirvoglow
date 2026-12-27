import React, { useEffect, useRef, useState } from 'react';
import { T } from '../lib/ui';
import { createPortal } from 'react-dom';
import { bnDigits } from '../lib/islamicMath';

interface Props {
  value: string; // HH:MM 24h
  onChange: (v: string) => void;
  bn?: boolean;
  label?: string;
  className?: string;
  display?: string;
  cancelLabel?: string;
  saveLabel?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

export const QgTimePicker: React.FC<Props> = ({ value, onChange, bn, label, className, cancelLabel, saveLabel, display }) => {
  const [open, setOpen] = useState(false);
  const [h24, m0] = (value || '08:00').split(':').map((x) => parseInt(x, 10) || 0);
  const [hour, setHour] = useState(((h24 + 11) % 12) + 1);
  const [minute, setMinute] = useState(m0);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(h24 >= 12 ? 'PM' : 'AM');
  const hourRef = useRef<HTMLDivElement>(null);
  const minRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const [hh, mm] = (value || '08:00').split(':').map((x) => parseInt(x, 10) || 0);
    setHour(((hh + 11) % 12) + 1);
    setMinute(mm);
    setAmpm(hh >= 12 ? 'PM' : 'AM');
    const t = setTimeout(() => {
      // Centre the selected value by scrolling only the wheel columns
      // (scrollIntoView would also scroll the page behind the sheet).
      if (hourRef.current) hourRef.current.scrollTop = (((hh + 11) % 12)) * 40;
      if (minRef.current) minRef.current.scrollTop = mm * 40;
    }, 60);
    return () => clearTimeout(t);
  }, [open, value]);

  const disp = `${pad(((h24 + 11) % 12) + 1)} : ${pad(m0)} ${h24 >= 12 ? 'PM' : 'AM'}`;
  const num = (n: number) => (bn ? bnDigits(pad(n)) : pad(n));

  const save = () => {
    let hh = hour % 12;
    if (ampm === 'PM') hh += 12;
    onChange(`${pad(hh)}:${pad(minute)}`);
    setOpen(false);
  };

  const col = (
    ref: React.RefObject<HTMLDivElement | null>,
    items: number[],
    sel: number,
    set: (n: number) => void,
  ) => (
    <div
      ref={ref}
      className="qg-tp-col"
      onScroll={(e) => {
        // Scrolling the wheel selects the centred value, like a real picker.
        const idx = Math.max(0, Math.min(items.length - 1, Math.round(e.currentTarget.scrollTop / 40)));
        if (items[idx] !== sel) set(items[idx]);
      }}
    >
      {items.map((n, i) => (
        <button
          key={n}
          type="button"
          data-sel={n === sel ? '1' : '0'}
          onClick={() => { set(n); ref.current?.scrollTo({ top: i * 40, behavior: 'smooth' }); }}
          className={`qg-tp-item font-mono-num${n === sel ? ' qg-tp-item-sel' : ''}`}
        >
          {num(n)}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className={`qg-tp-btn font-mono-num ${className || ''}`}
      >
        <span>{display || (bn ? bnDigits(disp) : disp)}</span>
        <img decoding="async" src="/icons/set-bell.svg" alt="" className="qg-tp-ico" aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div className="qg-tp-backdrop" onClick={() => setOpen(false)}>
            <div className="qg-tp-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={label}>
              <div className="qgp-crest" aria-hidden="true">
                <i />
                <svg viewBox="0 0 64 64" width="54" height="54">
                  <circle cx="32" cy="32" r="30" fill="#06281c" stroke="#e6c67c" strokeWidth="3" />
                  <circle cx="32" cy="32" r="25" fill="none" stroke="rgba(246,221,159,.5)" strokeDasharray="1.500 5.040" strokeWidth="3.500" />
                  <path d="M32 17v15l10 7" fill="none" stroke="#5ef2a5" strokeWidth="3.500" strokeLinecap="round" />
                  <circle cx="32" cy="32" r="3.500" fill="#f2d89d" />
                </svg>
                <i />
              </div>
              <div className="qg-tp-title">{label || (bn ? 'সময় বেছে নিন' : T("Choose Time"))}</div>
              <div className="qg-tp-preview font-mono-num">
                {num(hour)} : {num(minute)} <span>{ampm}</span>
              </div>
              <div className="qg-tp-wheels">
                <span className="qgp-band" aria-hidden="true" />
                {col(hourRef, Array.from({ length: 12 }, (_, i) => i + 1), hour, setHour)}
                <div className="qg-tp-colon">:</div>
                {col(minRef, Array.from({ length: 60 }, (_, i) => i), minute, setMinute)}
                <div className="qg-tp-ampm">
                  {(['AM', 'PM'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAmpm(a)}
                      className={`qg-tp-item${ampm === a ? ' qg-tp-item-sel' : ''}`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
              <div className="qg-tp-actions">
                <button type="button" className="qg-tp-cancel" onClick={() => setOpen(false)}>
                  {cancelLabel || (bn ? 'বাতিল' : T("Cancel"))}
                </button>
                <button type="button" className="qg-tp-save" onClick={save}>
                  {saveLabel || (bn ? '✓ ঠিক আছে' : T("✓ Save"))}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
