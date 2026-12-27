import React from 'react';

/** Opening screen: horizon glow, far skyline, main mosque and lit windows. */
export const SplashMosque: React.FC = () => (
  <div className="qgs-scene" aria-hidden="true">
    <span className="qgs-glow" />
    <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="qgs-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f4a35" /><stop offset="1" stopColor="#03150e" /></linearGradient>
      </defs>
      <path className="qgs-far" fill="#0a2e21" d="M0 120V84q14-18 28 0h8V70l4-8 4 8v14h12q18-26 36 0h14V72q10-13 20 0v12h108V72q10-13 20 0v12h14q18-26 36 0h12V70l4-8 4 8v14h8q14-18 28 0v36z" />
      <g className="qgs-front">
        {/* minarets */}
        {[40, 320].map((x) => (
          <g key={x}>
            <path fill="url(#qgs-wall)" d={`M${x - 6} 120V46h12v74z`} />
            <path fill="#d8b268" d={`M${x - 10} 46h20v5h-20zM${x - 9} 74h18v4h-18z`} />
            <path fill="url(#qgs-wall)" d={`M${x - 5} 46V34h10v12z`} />
            <path className="qgs-line" d={`M${x - 8} 34q0-9 8-16 8 7 8 16zM${x} 18v-7`} />
            <circle cx={x} cy="9" r="2.200" fill="#f2d89d" />
          </g>
        ))}
        {/* hall, side domes, main dome */}
        <path fill="url(#qgs-wall)" d="M62 120V82h236v38z" />
        <path className="qgs-line" d="M76 82q-4-16 22-30 26 14 22 30zM240 82q-4-16 22-30 26 14 22 30zM134 82C120 56 148 40 180 26c32 14 60 30 46 56z" />
        <path className="qgs-line" d="M180 26V12M98 52v-7M262 52v-7" />
        <path fill="#f2d89d" d="M183 2a6 6 0 1 0 5 9 5 5 0 0 1-5-9z" />
        <path fill="#d8b268" d="M62 82h236v3H62z" />
        {/* great arch and windows light one after another */}
        <path className="qgs-door" d="M164 120v-20q0-10 16-19 16 9 16 19v20z" />
        {[78, 102, 126, 146, 214, 234, 258, 282].map((x, i) => (
          <path key={x} className="qgs-win" style={{ animationDelay: `${1.1 + Math.abs(i - 3.5) * 0.18}s` }} d={`M${x - 5} 112V99q0-6 5-10 5 4 5 10v13z`} />
        ))}
      </g>
    </svg>
  </div>
);

/** Slow golden lattice star behind the emblem and rising motes of light. */
export const SplashSky: React.FC = () => (
  <>
    <svg className="qgs-star" viewBox="-100 -100 200 200" aria-hidden="true">
      {[0, 22.5, 45, 67.5].map((r) => <rect key={r} x="-62" y="-62" width="124" height="124" transform={`rotate(${r})`} />)}
      <circle r="88" /><circle r="96" strokeDasharray="1.500 6" />
    </svg>
    <span className="qgs-halo" aria-hidden="true" />
    <div className="qgs-motes" aria-hidden="true">
      {Array.from({ length: 22 }).map((_, i) => (
        <i key={i} style={{ left: `${(i * 47 + 6) % 96}%`, animationDelay: `${(i % 11) * 0.32}s`, animationDuration: `${3.2 + (i % 4) * 0.7}s` }} />
      ))}
    </div>
  </>
);
