import React from 'react';
import { T } from '../lib/ui';
import { bnDigits, KAABA_LAT, KAABA_LNG } from '../lib/islamicMath';

type Props = { lat: number; lng: number; path: Array<{ lat: number; lng: number }>; km: number; bearing: number; place: string; bn: boolean };

const COUNTRIES: Array<[string, string, number, number]> = [
  ['Saudi Arabia', 'সৌদি আরব', 45, 23.5], ['India', 'ভারত', 79, 22], ['Pakistan', 'পাকিস্তান', 69, 29.5], ['Bangladesh', 'বাংলাদেশ', 90.3, 23.8],
  ['Egypt', 'মিসর', 30, 26.5], ['Turkey', 'তুরস্ক', 34, 39], ['Russia', 'রাশিয়া', 70, 60], ['Indonesia', 'ইন্দোনেশিয়া', 114, -2],
  ['Malaysia', 'মালয়েশিয়া', 102, 4.2], ['Japan', 'জাপান', 138.5, 36.5], ['UAE', 'আমিরাত', 54.5, 24], ['France', 'ফ্রান্স', 2.5, 46.8],
  ['Spain', 'স্পেন', -3.7, 40.2], ['United Kingdom', 'যুক্তরাজ্য', -2, 54], ['United States', 'যুক্তরাষ্ট্র', -98, 39],
];

const x = (lon: number) => ((lon + 180) / 360) * 600;
const y = (la: number) => ((90 - la) / 180) * 300; // equirectangular NASA Blue Marble image

export function QiblaMap({ lat, lng, path, km, bearing, place, bn }: Props) {
  // Unwrap longitudes so a route across the date line stays one continuous line.
  let prev = lng;
  const route = [{ lat, lng }, ...path, { lat: KAABA_LAT, lng: KAABA_LNG }].map((p) => {
    let l = p.lng;
    while (l - prev > 180) l -= 360;
    while (l - prev < -180) l += 360;
    prev = l;
    return { x: x(l), y: y(p.lat) };
  });
  const me = route[0];
  const mk = route[route.length - 1];
  const xs = route.map((p) => p.x);
  const ys = route.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const RATIO = 0.82;
  // Frame the whole journey with room for the labels; nearby users still get a readable regional view.
  let w = Math.max(70, (maxX - minX) * 1.45, ((maxY - minY) * 1.7) / RATIO);
  w = Math.min(w, 300 / RATIO);
  const h = w * RATIO;
  const vx = (minX + maxX) / 2 - w / 2;
  const vy = Math.max(0, Math.min(300 - h, (minY + maxY) / 2 - h / 2));
  const u = w / 100; // 1% of the map width
  const d = route.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

  const clampX = (v: number) => Math.max(vx + 16 * u, Math.min(vx + w - 16 * u, v));
  const fit = (v: number, text: string) => { const half = Math.min(45, (text.length + 3) * 1.25) * u; return Math.max(vx + half, Math.min(vx + w - half, v)); };
  const meBelow = me.y >= mk.y;
  const meLabelY = me.y + (meBelow ? 8.5 : -5) * u;
  const mkLabelY = mk.y + (meBelow ? -7.5 : 10) * u;
  const taken = [{ x: clampX(me.x), y: meLabelY }, { x: clampX(mk.x), y: mkLabelY }, me, mk];
  const labels: Array<{ key: string; text: string; x: number; y: number }> = [];
  for (const [en, bnName, lo, la] of COUNTRIES) {
    for (const shift of [0, -600, 600]) {
      const p = { x: x(lo) + shift, y: y(la) };
      if (p.x < vx + 9 * u || p.x > vx + w - 9 * u || p.y < vy + 5 * u || p.y > vy + h - 4 * u) continue;
      if (taken.some((t) => Math.abs(t.x - p.x) < 17 * u && Math.abs(t.y - p.y) < 6 * u)) continue;
      taken.push(p);
      labels.push({ key: en, text: bn ? bnName : T(en), ...p });
    }
  }
  const halo = (size: number, color = '#ffffff'): React.SVGProps<SVGTextElement> => ({
    fill: color, fontSize: size * u, fontWeight: 800, textAnchor: 'middle',
    style: { paintOrder: 'stroke', stroke: 'rgba(0,18,30,.85)', strokeWidth: size * u * 0.26, strokeLinejoin: 'round' },
  });
  const n = (v: string) => (bn ? bnDigits(v) : v);

  return (
    <div className="qg-qmap">
      <svg viewBox={`${vx} ${vy} ${w} ${h}`} className="qg-qmap-svg" role="img" aria-label={bn ? 'স্যাটেলাইট মানচিত্রে মক্কার দিক' : T('Satellite map showing the direction to Makkah')}>
        {[-600, 0, 600].map((o) => <image key={o} href="/qibla-earth.jpg" x={o} y="0" width="600" height="300" preserveAspectRatio="none" />)}
        {labels.map((l) => <text key={l.key} x={l.x} y={l.y} {...halo(3.1, '#e8f3ee')}>{l.text}</text>)}
        <path d={d} fill="none" stroke="rgba(0,15,10,.6)" strokeWidth={2.1 * u} strokeLinecap="round" />
        <path d={d} fill="none" stroke="#5ef2a5" strokeWidth={1.1 * u} strokeLinecap="round" />
        <path d={d} className="qg-qmap-flow" fill="none" stroke="#ffffff" strokeWidth={0.55 * u} strokeLinecap="round" strokeDasharray={`${1.2 * u} ${3.8 * u}`} style={{ ['--qg-dash' as any]: `${-5 * u}px` }} />
        <circle cx={me.x} cy={me.y} r={4.2 * u} fill="#ffcf4d" fillOpacity=".28" />
        <circle cx={me.x} cy={me.y} r={1.9 * u} fill="#ffcf4d" stroke="#fff" strokeWidth={0.6 * u} />
        <circle cx={mk.x} cy={mk.y} r={5.6 * u} fill="#5ef2a5" fillOpacity=".3" />
        <g transform={`translate(${mk.x} ${mk.y}) scale(${u})`}>
          <rect x="-3" y="-3.2" width="6" height="6.2" rx=".6" fill="#0a0a0a" stroke="#e8c877" strokeWidth=".6" />
          <rect x="-3" y="-1.5" width="6" height="1.3" fill="#e8c877" />
        </g>
        <text x={fit(me.x, place)} y={meLabelY} {...halo(4)}>📍 {place}</text>
        <text x={clampX(mk.x)} y={mkLabelY} {...halo(4, '#9dffc9')}>{bn ? 'মক্কা 🕋' : T('Makkah 🕋')}</text>
      </svg>
      <div className="qg-qmap-info">
        <div><small>{bn ? 'আপনি' : T('You')}</small><b>{place}</b></div>
        <div><small>{bn ? 'কিবলা' : T('Qibla')}</small><b>{n(String(Math.round(bearing)))}°</b></div>
        <div><small>{bn ? 'মক্কা' : T('Makkah')}</small><b>{bn ? `${n(km.toLocaleString())} কিমি` : `${km.toLocaleString()} km`}</b></div>
      </div>
    </div>
  );
}
