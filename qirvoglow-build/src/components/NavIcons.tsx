import React from 'react';

/** Bottom menu icons: emerald eight-point tiles with gold artwork. */
const Tile: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id={`qgn-bg-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#17a374" /><stop offset="1" stopColor="#043a29" /></linearGradient>
      <linearGradient id={`qgn-au-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1c4" /><stop offset="1" stopColor="#dfae4a" /></linearGradient>
    </defs>
    <rect x="3" y="3" width="42" height="42" rx="15" fill={`url(#qgn-bg-${id})`} stroke="#d9b162" strokeWidth="2" />
    <rect x="6.500" y="6.500" width="35" height="35" rx="12" fill="none" stroke="rgba(255,232,170,.35)" strokeWidth="1" />
    <g fill={`url(#qgn-au-${id})`}>{children}</g>
  </svg>
);

const HOLE = '#06452f';

export const NavIcon: React.FC<{ id: string }> = ({ id }) => {
  if (id === 'home') return (
    <Tile id={id}>
      <path d="M24 9l1.200 3.500C31 14 34 18.500 34 23H14c0-4.500 3-9 8.800-10.500z" />
      <path d="M12 24.500h24V38H12z" />
      <path d="M20 38v-6.500q0-4 4-6 4 2 4 6V38z" fill={HOLE} />
      <circle cx="16.500" cy="29" r="1.700" fill={HOLE} /><circle cx="31.500" cy="29" r="1.700" fill={HOLE} />
    </Tile>
  );
  if (id === 'quran') return (
    <Tile id={id}>
      <path d="M23 15c-3.500-3-8-3.500-13-2.500v17c5-1 9.500-.5 13 2.500zM25 15c3.500-3 8-3.500 13-2.500v17c-5-1-9.500-.5-13 2.500z" />
      <g stroke={HOLE} strokeWidth="1.500" strokeLinecap="round" fill="none"><path d="M13.500 18q3.500-.5 6 1M13.500 22.500q3.500-.5 6 1M28.500 19q2.500-1.500 6-1M28.500 23.500q2.500-1.500 6-1" /></g>
      <path d="M15 33l9 3 9-3 3 6h-3.500l-2-2.500L24 39l-6.500-2.500-2 2.500H12z" />
    </Tile>
  );
  if (id === 'worship') return (
    <Tile id={id}>
      <path d="M22.800 37l-6.500-3.500c-2-1.200-3-3-2.800-5.500l1-9c.2-2 2.800-2 3 0l.3 6.500 3.200-9c.8-2 3-1.200 2.800.8z" />
      <path d="M25.200 37l6.500-3.500c2-1.200 3-3 2.800-5.500l-1-9c-.2-2-2.800-2-3 0l-.3 6.500-3.200-9c-.8-2-3-1.200-2.800.8z" />
      <path d="M27 8.500a4.500 4.500 0 1 1-6.500 4 3.600 3.600 0 0 0 6.500-4z" />
    </Tile>
  );
  if (id === 'library') return (
    <Tile id={id}>
      <path d="M11 13h7v25h-7zM20 10h8v28h-8z" />
      <path d="M29.500 15.500l6.500-1.700 5 22.700-6.500 1.700z" />
      <g fill={HOLE}><path d="M11 18h7v2.200h-7zM11 31h7v2.200h-7zM20 15h8v2.200h-8zM20 31h8v2.200h-8z" /><path d="M24 20.500l3 3.500-3 3.500-3-3.500z" /></g>
    </Tile>
  );
  return (
    <Tile id={id}>
      <path d="M24 9l4.200 4.800 6.400-.4-.4 6.400L39 24l-4.800 4.200.4 6.400-6.400-.4L24 39l-4.200-4.800-6.400.4.4-6.400L9 24l4.800-4.200-.4-6.400 6.400.4z" />
      <circle cx="24" cy="24" r="7" fill={HOLE} />
      <circle cx="24" cy="24" r="3" />
    </Tile>
  );
};
