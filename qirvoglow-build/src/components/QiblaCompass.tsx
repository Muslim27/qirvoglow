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
      <span className="qgq-script" aria-hidden="true" lang="ar">
        {['لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'اللَّهُ أَكْبَرُ كَبِيرًا', 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَالَمِينَ', 'سُبْحَانَ اللَّهِ الْعَظِيمِ', 'لَبَّيْكَ لَا شَرِيكَ لَكَ'].map((t) => <span key={t}>{t}</span>)}
      </span>
      <span className="qgq-motes" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 7) % 94}%`, top: `${(i * 53 + 5) % 92}%`, animationDelay: `${(i % 6) * 0.55}s` }} />)}</span>
      <div className="qgq-calli" aria-hidden="true" lang="ar" dir="rtl">فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ</div>
      <div className="qg-qcompass-read">
        <strong>{n(Math.round(bearing))}°</strong>
        <span>{bn ? 'কিবলা' : T('Qibla')} · {bn ? `কাবা ${n(km.toLocaleString())} কিমি` : T('{0} km to the Kaaba', km.toLocaleString())}</span>
      </div>
      <div className="qgq-stage">
      <svg viewBox="0 0 320 320" className="qg-qcompass-svg" aria-hidden="true">
        <defs>
          <linearGradient id="qcGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff2c4" /><stop offset="30%" stopColor="#c99a3c" /><stop offset="52%" stopColor="#fbe6a8" /><stop offset="100%" stopColor="#7d581a" />
          </linearGradient>
          <radialGradient id="qcFace" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#3b311d" /><stop offset="55%" stopColor="#1a160f" /><stop offset="100%" stopColor="#080706" />
          </radialGradient>
          <linearGradient id="qcBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ffd97a" stopOpacity="0" /><stop offset="100%" stopColor="#ffd97a" stopOpacity=".55" />
          </linearGradient>
          <linearGradient id="qcNeedle" x1="0" y1="0" x2="1" y2="0">
            <stop offset="50%" stopColor="#fff3c4" /><stop offset="50%" stopColor="#c8932a" />
          </linearGradient>
        </defs>
        <circle cx="160" cy="160" r="158" fill="url(#qcGold)" />
        <circle cx="160" cy="160" r="149" fill="#0d0b07" />
        {Array.from({ length: 48 }, (_, i) => (
          <circle key={i} className={i % 2 ? 'qgq-dot is-late' : 'qgq-dot'} cx="160" cy="6.500" r="2" fill="#fff6d8" transform={`rotate(${i * 7.5} 160 160)`} />
        ))}
        <circle cx="160" cy="160" r="142" fill="url(#qcFace)" stroke="url(#qcGold)" strokeWidth="2.500" />
        <g className="qg-qcompass-dial" style={{ transform: `rotate(${dialRef.current}deg)` }}>
          {Array.from({ length: 72 }, (_, i) => (
            <line key={i} x1="160" y1="24" x2="160" y2={i % 6 === 0 ? 37 : 30} stroke={i % 6 === 0 ? '#f6dc93' : 'rgba(255,236,190,.4)'} strokeWidth={i % 6 === 0 ? 2.4 : 1} transform={`rotate(${i * 5} 160 160)`} />
          ))}
          {[30, 60, 120, 150, 210, 240, 300, 330].map((d) => (
            <text key={d} x="160" y="52" textAnchor="middle" fill="rgba(255,236,190,.7)" fontSize="10.500" fontWeight="700" transform={`rotate(${d} 160 160)`}>{n(d)}</text>
          ))}
          {cardinals.map((c, i) => (
            <text key={i} x="160" y="58" textAnchor="middle" fill={i === 0 ? '#ff7b7b' : '#fff3cf'} fontSize="20" fontWeight="800" transform={`rotate(${i * 90} 160 160)`}>{c}</text>
          ))}
          {[15, 30, 60, 75].map((d) => (
            <rect key={`r${d}`} x="92" y="92" width="136" height="136" fill="none" stroke="rgba(246,220,147,.13)" transform={`rotate(${d} 160 160)`} />
          ))}
          <g transform={`rotate(${bearing} 160 160)`}>
            <path className="qgq-beam" d="M160 160 L130 34 A130 130 0 0 1 190 34 Z" fill="url(#qcBeam)" />
          </g>
          {/* eight-pointed rosette */}
          {[0, 45].map((d) => (
            <rect key={d} x="104" y="104" width="112" height="112" fill="rgba(246,220,147,.05)" stroke="rgba(246,220,147,.38)" transform={`rotate(${d} 160 160)`} />
          ))}
          <circle cx="160" cy="160" r="90" fill="none" stroke="rgba(246,220,147,.3)" strokeDasharray="2 6" />
          <circle cx="160" cy="160" r="46" fill="none" stroke="rgba(246,220,147,.3)" />
          <g transform={`rotate(${bearing} 160 160)`}>
            <path d="M160 106 L175 162 L160 152 L145 162 Z" fill="url(#qcNeedle)" stroke="#5a3d08" strokeWidth="1" />
            <path d="M160 218 L168 158 L160 166 L152 158 Z" fill="rgba(255,236,190,.3)" />
            <line className="qgq-flow" x1="160" y1="150" x2="160" y2="104" stroke="#ffe9a8" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
            {/* the Kaaba, at the rim in the Qibla direction */}
            <g transform="translate(160 76)">
              <circle r="27" fill="none" stroke="#ffd97a" strokeWidth="2" className="qgq-ripple" />
              <circle r="30" fill="#f6dc93" opacity=".16" className="qgq-halo" />
              <circle r="25" fill="#0d0b07" stroke="url(#qcGold)" strokeWidth="3" />
              <path d="M0 -15 L14 -8 L0 -1 L-14 -8 Z" fill="#3a3a40" />
              <path d="M-14 -8 L0 -1 V16 L-14 9 Z" fill="#111114" />
              <path d="M14 -8 L0 -1 V16 L14 9 Z" fill="#232329" />
              <path d="M-14 -4 L0 3 L14 -4 V0 L0 7 L-14 0 Z" fill="#eecb75" />
              <path d="M4 9.500 L9 7 V11.500 L4 14 Z" fill="#d8ac4c" />
            </g>
          </g>
        </g>
        <circle cx="160" cy="160" r="15" fill="url(#qcGold)" />
        <circle cx="160" cy="160" r="6" fill="#0d0b07" />
        {/* fixed marker: the top of the phone */}
        <path d="M160 30 L146 2 L174 2 Z" fill={facing ? '#ffd45c' : '#ffffff'} stroke="#0d0b07" strokeWidth="2.500" />
      </svg>
      <span className="qgq-sweep" aria-hidden="true" />
      </div>
      <div className="qg-qcompass-turn">
        {facing
          ? (bn ? '✅ এখন কিবলার দিকে আছেন' : T('✅ Facing the Qibla'))
          : diff > 0
            ? (bn ? `ডানে ঘুরুন ${n(Math.round(diff))}°` : T('Turn right {0}°', Math.round(diff))) + ' ↻'
            : '↺ ' + (bn ? `বামে ঘুরুন ${n(Math.round(-diff))}°` : T('Turn left {0}°', Math.round(-diff)))}
      </div>
      <p className="qg-qcompass-hint">{bn ? 'কাবার ছবিটা যেদিকে, সেদিকেই কিবলা। ছবিটা ওপরের সাদা তীরে এলে আপনি কিবলামুখী।' : T('The Kaaba shows the Qibla direction. When it reaches the white arrow, you are facing the Qibla.')}</p>
    </div>
  );
}
