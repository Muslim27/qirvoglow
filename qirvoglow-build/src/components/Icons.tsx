import React from 'react';

interface IconProps {
  className?: string;
}

/** Custom drawn QirvoGlow geometric icons — unified 1.6px stroke, sacred minimalist geometry */

export const QGBrandMark: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <path d="M20 4L24.2 11.8L32 10L29.2 17.8L36 22L28.6 25L29.2 33L22 29.8L20 36L18 29.8L10.8 33L11.4 25L4 22L10.8 17.8L8 10L15.8 11.8L20 4Z" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" />
    <path d="M9 28.5C12.5 26.8 16.5 27 20 29C23.5 27 27.5 26.8 31 28.5V19.5C27.5 17.8 23.5 18 20 20.5C16.5 18 12.5 17.8 9 19.5V28.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <line x1="20" y1="20.5" x2="20" y2="29" stroke="currentColor" strokeWidth="1.4" />
    <path d="M20 8.5L21.5 12L25 13.5L21.5 15L20 18.5L18.5 15L15 13.5L18.5 12L20 8.5Z" fill="#5EF2A5" />
  </svg>
);

export const QGIconHome: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 11.5L12 4.5L20 11.5" />
    <path d="M6.5 10.2V19.5H17.5V10.2" />
    <path d="M10 19.5V14.5C10 13.4 10.9 12.5 12 12.5C13.1 12.5 14 13.4 14 14.5V19.5" />
  </svg>
);

export const QGIconQuran: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M3 6.5C5.8 5.2 9.2 5.4 12 7.2C14.8 5.4 18.2 5.2 21 6.5V18.2C18.2 16.9 14.8 17.1 12 18.9C9.2 17.1 5.8 16.9 3 18.2V6.5Z" />
    <line x1="12" y1="7.2" x2="12" y2="18.9" />
    <path d="M6.5 10H9.5M14.5 10H17.5" strokeOpacity="0.7" />
  </svg>
);

export const QGIconCrescent: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18.5 14.8A7.5 7.5 0 0 1 9.2 5.5a7.5 7.5 0 1 0 9.3 9.3Z" />
    <path d="M17.5 5.2l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5Z" fill="currentColor" stroke="none" />
  </svg>
);

export const QGIconCompass: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <polygon points="12,6.5 14.6,12 12,17.5 9.4,12" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

export const QGIconBeads: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
    <circle cx="12" cy="5.5" r="1.6" />
    <circle cx="17" cy="8.5" r="1.6" />
    <circle cx="17" cy="14" r="1.6" />
    <circle cx="12" cy="17" r="1.6" />
    <circle cx="7" cy="14" r="1.6" />
    <circle cx="7" cy="8.5" r="1.6" />
    <path d="M12 18.6V21.5" strokeLinecap="round" />
  </svg>
);

export const QGIconStar8: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="1" />
    <rect x="6" y="6" width="12" height="12" rx="1" transform="rotate(45 12 12)" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </svg>
);

export const QGIconMosque: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 19.5V12.5C5 9 8.2 7.2 12 4.5C15.8 7.2 19 9 19 12.5V19.5H5Z" />
    <path d="M10 19.5V15.5C10 14.4 10.9 13.5 12 13.5C13.1 13.5 14 14.4 14 15.5V19.5" />
    <path d="M3 19.5H21" />
  </svg>
);

export const QGIconHands: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 18V8.5M12 18C9.2 18 6 15.8 6 12.2V9.5L8.2 10.5M12 18C14.8 18 18 15.8 18 12.2V9.5L15.8 10.5" />
    <path d="M12 4.5L12.7 6L14.2 6.7L12.7 7.4L12 8.9L11.3 7.4L9.8 6.7L11.3 6L12 4.5Z" fill="currentColor" stroke="none" />
  </svg>
);

export const QGIconScroll: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M7 5H18C19.1 5 20 5.9 20 7V15C20 17.2 18.2 19 16 19H6C4.9 19 4 18.1 4 17V8C4 6.3 5.3 5 7 5Z" />
    <line x1="8" y1="9.5" x2="16" y2="9.5" />
    <line x1="8" y1="13" x2="14" y2="13" />
  </svg>
);

export const QGIconAlarm: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="13" r="7" />
    <path d="M12 9.5V13L14.5 14.5" />
    <path d="M5 6.5L7.8 4.2M19 6.5L16.2 4.2" />
  </svg>
);

export const QGIconSliders: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className} aria-hidden="true">
    <line x1="4" y1="7" x2="20" y2="7" />
    <circle cx="9" cy="7" r="2.2" fill="var(--qg-bg)" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <circle cx="15" cy="12" r="2.2" fill="var(--qg-bg)" />
    <line x1="4" y1="17" x2="20" y2="17" />
    <circle cx="10" cy="17" r="2.2" fill="var(--qg-bg)" />
  </svg>
);

export const QGAyahOrnament: React.FC<{ number: number; className?: string }> = ({ number, className = 'w-9 h-9' }) => (
  <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`} aria-label={`Ayah ${number}`}>
    <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
      <rect x="8" y="8" width="24" height="24" rx="2" stroke="var(--qg-gold)" strokeOpacity="0.65" strokeWidth="1.3" />
      <rect x="8" y="8" width="24" height="24" rx="2" transform="rotate(45 20 20)" stroke="var(--qg-gold)" strokeOpacity="0.45" strokeWidth="1.1" />
      <circle cx="20" cy="20" r="11" fill="var(--qg-gold-soft)" />
    </svg>
    <span className="absolute font-mono-num text-[11px] font-semibold" style={{ color: 'var(--qg-gold)' }}>
      {number}
    </span>
  </span>
);
