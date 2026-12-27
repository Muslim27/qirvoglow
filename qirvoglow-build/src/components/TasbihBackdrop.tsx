import React from 'react';

/** Arabic calligraphy behind the tasbih (shown in the two light themes). */
const WORDS: [string, number, number, number, number][] = [
  ['سُبْحَانَ ٱللَّٰهِ', 24, 7, 44, -10], ['ٱلْحَمْدُ لِلَّٰهِ', 76, 16, 40, 8],
  ['ٱللَّٰهُ أَكْبَرُ', 22, 34, 46, 9], ['لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', 72, 46, 38, -7],
  ['أَسْتَغْفِرُ ٱللَّٰهَ', 28, 62, 40, -8], ['سُبْحَانَ ٱللَّٰهِ وَبِحَمْدِهِ', 66, 74, 32, 7],
  ['ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', 40, 87, 34, -5], ['ٱلْحَمْدُ لِلَّٰهِ', 74, 96, 36, 9],
];

export const TasbihBackdrop: React.FC = () => (
  <div className="qgt-backdrop" aria-hidden="true">
    {WORDS.map(([w, x, y, size, rot], i) => (
      <span key={i} dir="rtl" lang="ar" className="font-quran-uthmani" style={{ left: `${x}%`, top: `${y}%`, fontSize: size, transform: `translate(-50%,-50%) rotate(${rot}deg)` }}>{w}</span>
    ))}
  </div>
);
