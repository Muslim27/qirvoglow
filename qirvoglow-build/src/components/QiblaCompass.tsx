import React, { useRef } from 'react';
import { T } from '../lib/ui';
import { bnDigits } from '../lib/islamicMath';

type Props = { heading: number; bearing: number; km: number; bn: boolean };

export function QiblaCompass({ heading, bearing, km, bn }: Props) {
  // Keep the dial angle continuous so it never spins the long way round at 359° → 0°.
  const dialRef = useRef(0);
  const delta = ((((-heading - dialRef.current) % 360) + 540) % 360) - 180;
  dialRef.current += delta;

  const diff = ((((bearing - heading) % 360) + 540) % 360) - 180; // + means turn right
  const facing = Math.abs(diff) < 5;
  const n = (v: number | string) => (bn ? bnDigits(v) : String(v));
  const cardinals = bn ? ['উ', 'পূ', 'দ', 'প'] : [T('N'), T('E'), T('S'), T('W')];

  return (
    <div className={`qg-qcompass ${facing ? 'is-facing' : ''}`}>
      <div className="qg-qcompass-read">
        <strong>{n(Math.round(bearing))}°</strong>
        <span>{bn ? 'কিবলা' : T('Qibla')} · {bn ? `কাবা ${n(km.toLocaleString())} কিমি` : T('{0} km to the Kaaba', km.toLocaleString())}</span>
      </div>
      <svg viewBox="0 0 320 320" className="qg-qcompass-svg" aria-hidden="true">
        <defs>
          <linearGradient id="qcGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbeab4" /><stop offset="35%" stopColor="#c99a3c" /><stop offset="55%" stopColor="#f6dc93" /><stop offset="100%" stopColor="#8a6420" />
          </linearGradient>
          <radialGradient id="qcFace" cx="50%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#14694a" /><stop offset="65%" stopColor="#0a3b2a" /><stop offset="100%" stopColor="#041d15" />
          </radialGradient>
          <linearGradient id="qcNeedle" x1="0" y1="0" x2="1" y2="0">
            <stop offset="50%" stopColor="#7dffb8" /><stop offset="50%" stopColor="#1fb873" />
          </linearGradient>
        </defs>
        <circle cx="160" cy="160" r="156" fill="url(#qcGold)" />
        <circle cx="160" cy="160" r="146" fill="#06261b" />
        <circle cx="160" cy="160" r="140" fill="url(#qcFace)" stroke="url(#qcGold)" strokeWidth="1.5" />
        <g className="qg-qcompass-dial" style={{ transform: `rotate(${dialRef.current}deg)` }}>
          {Array.from({ length: 72 }, (_, i) => (
            <line key={i} x1="160" y1="26" x2="160" y2={i % 6 === 0 ? 40 : 33} stroke={i % 6 === 0 ? '#f6dc93' : 'rgba(255,255,255,.35)'} strokeWidth={i % 6 === 0 ? 2.2 : 1} transform={`rotate(${i * 5} 160 160)`} />
          ))}
          {[30, 60, 120, 150, 210, 240, 300, 330].map((d) => (
            <text key={d} x="160" y="56" textAnchor="middle" fill="rgba(255,255,255,.65)" fontSize="11" fontWeight="600" transform={`rotate(${d} 160 160)`}>{n(d)}</text>
          ))}
          {cardinals.map((c, i) => (
            <text key={i} x="160" y="62" textAnchor="middle" fill={i === 0 ? '#ff6b6b' : '#fff6dc'} fontSize="21" fontWeight="800" transform={`rotate(${i * 90} 160 160)`}>{c}</text>
          ))}
          <circle cx="160" cy="160" r="86" fill="none" stroke="rgba(246,220,147,.22)" />
          <path d="M160 82 L170 160 L160 238 L150 160 Z M82 160 L160 151 L238 160 L160 169 Z" fill="rgba(246,220,147,.10)" stroke="rgba(246,220,147,.30)" />
          <g transform={`rotate(${bearing} 160 160)`}>
            <path d="M160 74 L174 160 L160 150 L146 160 Z" fill="url(#qcNeedle)" />
            <path d="M160 222 L168 160 L160 168 L152 160 Z" fill="rgba(255,255,255,.28)" />
            <g transform="translate(160 66)">
              <circle r="22" fill="#052118" stroke="url(#qcGold)" strokeWidth="2.5" />
              <rect x="-11" y="-10" width="22" height="21" rx="2" fill="#0a0a0a" stroke="#d8b268" strokeWidth="1.2" />
              <rect x="-11" y="-4" width="22" height="4" fill="#e8c877" />
              <rect x="1" y="3" width="5" height="8" fill="#c99a3c" />
            </g>
          </g>
        </g>
        <circle cx="160" cy="160" r="13" fill="url(#qcGold)" />
        <circle cx="160" cy="160" r="5" fill="#052118" />
        {/* fixed marker: the top of the phone */}
        <path d="M160 26 L149 4 L171 4 Z" fill={facing ? '#7dffb8' : '#ffffff'} stroke="#052118" strokeWidth="2" />
      </svg>
      <div className="qg-qcompass-turn">
        {facing
          ? (bn ? '✅ এখন কিবলার দিকে আছেন' : T('✅ Facing the Qibla'))
          : diff > 0
            ? (bn ? `ডানে ঘুরুন ${n(Math.round(diff))}°` : T('Turn right {0}°', Math.round(diff))) + ' ↻'
            : '↺ ' + (bn ? `বামে ঘুরুন ${n(Math.round(-diff))}°` : T('Turn left {0}°', Math.round(-diff)))}
      </div>
      <p className="qg-qcompass-hint">{bn ? 'ফোন সমতল ধরে ধীরে ঘোরান — সবুজ কাঁটা উপরে এলেই কিবলা।' : T('Hold the phone flat and turn slowly — the green needle points to the Qibla.')}</p>
    </div>
  );
}
