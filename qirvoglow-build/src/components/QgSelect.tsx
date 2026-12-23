import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Premium glass 3D dropdown — replaces native <select> everywhere
 * (Sheikh 2026-12-21: city / calculation / Asr / adhan must open a
 * beautiful premium page with country flags, not the grey system list).
 * Trigger stays in place; the option sheet is a portal (outside <main>,
 * so flat-paint scroll rules cannot kill its animation).
 */
export interface QgSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: string; // emoji (flag) shown in a glass disc
  img?: string; // photo shown in a glass disc instead of emoji
}

interface QgSelectProps {
  value: string;
  options: QgSelectOption[];
  onChange: (value: string) => void;
  title: string;
  ariaLabel?: string;
  gold?: boolean;
}

export const QgSelect: React.FC<QgSelectProps> = ({ value, options, onChange, title, ariaLabel, gold }) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const disc = (o: QgSelectOption, cls: string) => (
    <span className={cls} aria-hidden="true">
      {o.img ? <img decoding="async" src={o.img} alt="" /> : (o.icon || '✦')}
    </span>
  );

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel || title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`qg-select-trigger${gold ? ' qg-select-gold' : ''}`}
      >
        {selected && disc(selected, 'qg-select-disc')}
        <span className="qg-select-value">{selected?.label}</span>
        <span className="qg-select-chevron" aria-hidden="true">▾</span>
      </button>
      {open && createPortal(
        <div className="qg-select-backdrop" onClick={() => setOpen(false)} role="presentation">
          <div
            className="qg-select-sheet"
            role="listbox"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="qg-select-ornament" aria-hidden="true">❖&nbsp;&nbsp;☾&nbsp;&nbsp;❖</div>
            <div className="qg-select-head">
              <h3 className="qg-select-title">{title}</h3>
              <button type="button" className="qg-select-close" aria-label="Close" onClick={() => setOpen(false)}>✕</button>
            </div>
            <div className="qg-select-list">
              {options.map((o) => {
                const active = o.value === value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`qg-select-option${active ? ' qg-select-active' : ''}`}
                    onClick={() => { onChange(o.value); setOpen(false); }}
                  >
                    {disc(o, 'qg-select-disc qg-select-disc-lg')}
                    <span className="qg-select-opt-text">
                      <span className="qg-select-opt-label">{o.label}</span>
                      {o.sublabel && <span className="qg-select-opt-sub">{o.sublabel}</span>}
                    </span>
                    {active
                      ? <span className="qg-select-check" aria-hidden="true">✓</span>
                      : <span className="qg-select-ring" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};
