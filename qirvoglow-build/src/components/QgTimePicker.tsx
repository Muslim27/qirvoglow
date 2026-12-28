import React, { useEffect, useState } from 'react';
import { T } from '../lib/ui';
import { createPortal } from 'react-dom';
import { bnDigits } from '../lib/islamicMath';
import { QgWheel } from './QgWheel';

interface Props {
  value: string; // HH:MM 24h
  onChange: (v: string) => void;
  bn?: boolean;
  label?: string;
  className?: string;
  display?: string;
  cancelLabel?: string;
  saveLabel?: string;
  hint?: string; // small "change" chip inside the button
}

const pad = (n: number) => String(n).padStart(2, '0');

export const QgTimePicker: React.FC<Props> = ({ value, onChange, bn, label, className, cancelLabel, saveLabel, display, hint }) => {
  const [open, setOpen] = useState(false);
  const [h24, m0] = (value || '08:00').split(':').map((x) => parseInt(x, 10) || 0);
  const [hour, setHour] = useState(((h24 + 11) % 12) + 1);
  const [minute, setMinute] = useState(m0);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(h24 >= 12 ? 'PM' : 'AM');
  useEffect(() => {
    if (!open) return;
    const [hh, mm] = (value || '08:00').split(':').map((x) => parseInt(x, 10) || 0);
    setHour(((hh + 11) % 12) + 1);
    setMinute(mm);
    setAmpm(hh >= 12 ? 'PM' : 'AM');
  }, [open]);

  const disp = `${pad(((h24 + 11) % 12) + 1)} : ${pad(m0)} ${h24 >= 12 ? 'PM' : 'AM'}`;
  const num = (n: number) => (bn ? bnDigits(pad(n)) : pad(n));

  const save = () => {
    let hh = hour % 12;
    if (ampm === 'PM') hh += 12;
    onChange(`${pad(hh)}:${pad(minute)}`);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          setHour(((h24 + 11) % 12) + 1); setMinute(m0); setAmpm(h24 >= 12 ? 'PM' : 'AM'); setOpen(true);
        }}
        className={`qg-tp-btn font-mono-num ${className || ''}`}
      >
        <span>{display || (bn ? bnDigits(disp) : disp)}</span>
        {hint ? <em className="qg-tp-hint">{hint}</em> : <img decoding="async" src="/icons/set-bell.svg" alt="" className="qg-tp-ico" aria-hidden="true" />}
      </button>
      {open &&
        createPortal(
          <div className="qg-tp-backdrop" onClick={() => setOpen(false)}>
            <div className="qg-tp-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={label}>
              <div className="qgp-calli" aria-hidden="true" lang="ar" dir="rtl">حَيَّ عَلَى الصَّلَاة</div>
              <div className="qg-tp-title">{label || (bn ? 'সময় বেছে নিন' : T("Choose Time"))}</div>
              <div className="qgp-how">{bn ? 'সংখ্যা ওপরে-নিচে টানুন, বা ▲ ▼ চাপুন' : T("Drag the numbers up or down, or tap ▲ ▼")}</div>
              <div className="qg-tp-preview font-mono-num">
                {num(hour)} : {num(minute)} <span>{ampm}</span>
              </div>
              <div className="qg-tp-wheels">
                <span className="qgp-band" aria-hidden="true" />
                <QgWheel name={bn ? 'ঘণ্টা' : T("Hour")} count={12} index={hour % 12} onChange={(i) => setHour(i === 0 ? 12 : i)} text={(i) => num(i === 0 ? 12 : i)} />
                <div className="qg-tp-colon">:</div>
                <QgWheel name={bn ? 'মিনিট' : T("Minute")} count={60} index={minute} onChange={setMinute} text={num} />
              </div>
              <div className="qgp-ampm">
                {(['AM', 'PM'] as const).map((a) => (
                  <button key={a} type="button" aria-pressed={ampm === a} onClick={() => setAmpm(a)} className={ampm === a ? 'is-sel' : ''}>
                    <b>{a}</b>
                    <i>{a === 'AM' ? (bn ? 'রাত ১২টা – দুপুর' : T("Midnight – noon")) : (bn ? 'দুপুর – রাত' : T("Noon – midnight"))}</i>
                  </button>
                ))}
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
