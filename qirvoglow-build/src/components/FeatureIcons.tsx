import React from 'react';

/** Crescent with a hanging fanoos. */
export function RamadanIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#131a46" stroke="#e6c67c" strokeWidth="2" />
      <path d="M31 9 A22 22 0 1 0 52 40 A18 18 0 1 1 31 9 Z" fill="#ffe5a0" />
      <path d="M43 8 V19" stroke="#e6c67c" strokeWidth="1.6" />
      <path d="M36 25 Q43 17 50 25 Z" fill="#e6c67c" />
      <path d="M37 26 H49 L52 36 L48 45 H38 L34 36 Z" fill="#8a5a12" stroke="#ffe5a0" strokeWidth="1.6" />
      <path d="M43 29 Q48 36 43 42 Q38 36 43 29 Z" fill="#fff6cf" />
      <path d="M39 46 H47 L45 50 H41 Z" fill="#e6c67c" />
      <circle cx="17" cy="16" r="1.6" fill="#fff" /><circle cx="55" cy="47" r="1.2" fill="#fff" />
    </svg>
  );
}

/** Stacked gold coins. */
export function ZakatIcon({ size = 56 }: { size?: number }) {
  const stack = (x: number, top: number, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const y = top + (n - 1 - i) * 7;
      return (
        <g key={i}>
          <path d={`M${x - 11} ${y} v5 a11 4.5 0 0 0 22 0 v-5 Z`} fill="#b98a2c" />
          <ellipse cx={x} cy={y} rx="11" ry="4.5" fill="#ffe29a" stroke="#8a5f12" strokeWidth=".8" />
        </g>
      );
    });
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#17130c" stroke="#e6c67c" strokeWidth="2" />
      {stack(22, 34, 3)}
      {stack(42, 27, 4)}
      <path d="M31 8 l2.4 5.2 5.6 .7 -4.1 3.9 1.1 5.6 -5 -2.8 -5 2.8 1.1 -5.6 -4.1 -3.9 5.6 -.7 Z" fill="#fff1c2" />
    </svg>
  );
}
